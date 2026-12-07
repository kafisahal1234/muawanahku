#!/usr/bin/env bash
# Persiapan paket Blaze MuawanahQu — jalankan SEKALI di Google Cloud Shell (console.cloud.google.com → ikon >_ di kanan atas)
# setelah proyek Firebase dipindah ke paket Blaze:
#   curl -fsSL https://raw.githubusercontent.com/kafisahal1234/muawanahku/main/tools/blaze/siapkan.sh | bash
# Aman diulang: langkah yang sudah ada dilewati. Tidak mengubah data santri/guru.
set -uo pipefail
P=muawanahku-15687
SA=firebase-adminsdk-fbsvc@$P.iam.gserviceaccount.com
BUCKET=muawanahku-15687.firebasestorage.app
ok() { echo "  ✓ $*"; }; lewat() { echo "  • $*"; }; judul() { echo; echo "== $*"; }
gcloud config set project "$P" -q >/dev/null
NUM=$(gcloud projects describe "$P" --format='value(projectNumber)')

judul "1. Lokasi database"
LOK=$(gcloud firestore databases describe --database='(default)' --format='value(locationId)')
case "$LOK" in nam5) WIL=us-central1;; eur3) WIL=europe-west1;; *) WIL=$LOK;; esac
ok "Firestore di $LOK → lokasi fungsi $WIL"

judul "2. Menyalakan layanan Google Cloud yang dibutuhkan"
gcloud services enable cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  cloudscheduler.googleapis.com eventarc.googleapis.com pubsub.googleapis.com firebasestorage.googleapis.com \
  cloudbilling.googleapis.com billingbudgets.googleapis.com firebaserules.googleapis.com firebaseextensions.googleapis.com -q && ok "layanan aktif"

judul "3. Izin akun layanan (deploy dari GitHub tanpa kunci + menjalankan fungsi)"
for R in roles/cloudfunctions.admin roles/run.admin roles/iam.serviceAccountUser roles/artifactregistry.admin roles/cloudscheduler.admin \
         roles/eventarc.admin roles/eventarc.eventReceiver roles/run.invoker roles/pubsub.admin roles/cloudbuild.builds.editor \
         roles/firebaserules.admin roles/storage.objectAdmin roles/serviceusage.serviceUsageConsumer roles/firebasestorage.admin roles/firebaseextensions.viewer roles/serviceusage.serviceUsageAdmin roles/iam.securityReviewer; do
  gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role="$R" --condition=None -q >/dev/null && ok "$R"
done
# agen layanan Google (biasanya diatur otomatis; dipasang di sini karena kebijakan organisasi bisa mematikan pemberian otomatis)
gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:service-$NUM@gcp-sa-pubsub.iam.gserviceaccount.com" --role=roles/iam.serviceAccountTokenCreator --condition=None -q >/dev/null && ok "Pub/Sub"
for R in roles/cloudbuild.builds.builder roles/artifactregistry.writer roles/logging.logWriter roles/run.invoker roles/eventarc.eventReceiver; do
  gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$NUM-compute@developer.gserviceaccount.com" --role="$R" --condition=None -q >/dev/null && ok "build: $R"
done

judul "4. Cadangan database otomatis (harian 7 hari + pekanan 14 pekan)"
ADA=$(gcloud firestore backups schedules list --database='(default)' --format='value(dailyRecurrence,weeklyRecurrence.day)' 2>/dev/null)
if echo "$ADA" | grep -q '{}'; then lewat "cadangan harian sudah ada"; else gcloud firestore backups schedules create --database='(default)' --recurrence=daily --retention=7d -q >/dev/null && ok "harian"; fi
if echo "$ADA" | grep -q 'SUNDAY'; then lewat "cadangan pekanan sudah ada"; else gcloud firestore backups schedules create --database='(default)' --recurrence=weekly --day-of-week=SUN --retention=14w -q >/dev/null && ok "pekanan (Ahad)"; fi

judul "5. Hapus otomatis (TTL) — field hapusPada"
for C in mk_story mk_storyLihat mk_dm mk_notifLog; do
  gcloud firestore fields ttls update hapusPada --collection-group="$C" --enable-ttl --async -q >/dev/null 2>&1 && ok "$C" || lewat "$C (sudah/sedang diproses)"
done

judul "6. Cloud Storage: CORS (agar foto bisa dipakai kanvas & disimpan di HP) + hapus otomatis"
T=$(mktemp -d)
cat > "$T/cors.json" <<'J'
[{ "origin": ["https://muawanahku.santripay.com", "https://login.muawanahqu.com", "https://www.muawanahqu.com"], "method": ["GET", "HEAD"], "responseHeader": ["Content-Type", "Content-Length"], "maxAgeSeconds": 3600 }]
J
cat > "$T/lc.json" <<'J'
{ "rule": [
  { "action": { "type": "Delete" }, "condition": { "age": 2, "matchesPrefix": ["story/"] } },
  { "action": { "type": "Delete" }, "condition": { "age": 914, "matchesPrefix": ["album/"] } }
] }
J
if gcloud storage buckets describe "gs://$BUCKET" --format='value(name)' >/dev/null 2>&1; then
  gcloud storage buckets update "gs://$BUCKET" --cors-file="$T/cors.json" --lifecycle-file="$T/lc.json" -q >/dev/null && ok "CORS + story 2 hari, album 2,5 tahun"
  echo "  Lokasi bucket: $(gcloud storage buckets describe "gs://$BUCKET" --format='value(location)')"
else lewat "Bucket belum ada: buka Firebase Console → Storage → Mulai, lalu jalankan skrip ini lagi"; fi

judul "7. Anggaran + peringatan email (20%, 50%, 100%) + topik rem darurat"
gcloud pubsub topics describe anggaran-mq >/dev/null 2>&1 || gcloud pubsub topics create anggaran-mq -q >/dev/null; ok "topik anggaran-mq"
BA=$(gcloud billing projects describe "$P" --format='value(billingAccountName)' | sed 's#billingAccounts/##')
if [ -z "$BA" ]; then lewat "Proyek belum terhubung akun penagihan (belum Blaze?)"; else
  CUR=$(gcloud billing accounts describe "$BA" --format='value(currencyCode)' 2>/dev/null)
  case "$CUR" in IDR) JML=100000IDR;; USD|"") JML=6USD;; *) JML="";; esac
  ADA_ANG=$(gcloud billing budgets list --billing-account="$BA" --format='value(name)' 2>/dev/null | head -1)
  if [ -n "$ADA_ANG" ]; then lewat "anggaran sudah ada (dibuat Ustadz) — tidak dibuat lagi. Agar rem darurat bisa dipakai, sambungkan anggaran itu ke topik Pub/Sub anggaran-mq (Billing → Budgets → Edit → Connect a Pub/Sub topic)"
  elif [ -n "$JML" ]; then
    gcloud billing budgets create --billing-account="$BA" --display-name="MuawanahQu" --budget-amount="$JML" --filter-projects="projects/$P" \
      --threshold-rule=percent=0.2 --threshold-rule=percent=0.5 --threshold-rule=percent=1.0 \
      --notifications-rule-pubsub-topic="projects/$P/topics/anggaran-mq" -q >/dev/null && ok "anggaran $JML per bulan (email ke admin penagihan)"
  else lewat "Mata uang $CUR: buat anggaran manual di Billing → Budgets & alerts"; fi
fi

judul "SELESAI. Isi di GitHub → repo → Settings → Secrets and variables → Actions → Variables:"
echo "  BLAZE = ya"
echo "  WILAYAH_FIRESTORE = $WIL"
echo "(Rem darurat yang mematikan penagihan otomatis TIDAK dinyalakan. Lihat tools/blaze/PANDUAN.md bila ingin memakainya.)"
