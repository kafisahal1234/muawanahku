#!/usr/bin/env bash
# Menyambungkan data biaya ke layar Pantauan Aplikasi (Admin). Jalankan SEKALI di Google Cloud Shell dengan akun pemilik proyek:
#   curl -fsSL https://raw.githubusercontent.com/kafisahal1234/muawanahku/main/tools/blaze/pantau.sh | bash
# Aman diulang. Hanya memberi izin MEMBACA angka pemakaian dan menyambungkan anggaran yang sudah ada; penagihan dan data pondok tidak diubah.
set -uo pipefail
P=muawanahku-15687
SA=firebase-adminsdk-fbsvc@$P.iam.gserviceaccount.com
ok() { echo "  ✓ $*"; }; gagal() { echo "  ✗ $*"; }
gcloud config set project "$P" -q >/dev/null 2>&1

echo "1. Izin membaca angka pemakaian"
gcloud services enable monitoring.googleapis.com pubsub.googleapis.com cloudbilling.googleapis.com billingbudgets.googleapis.com -q >/dev/null 2>&1
gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role=roles/monitoring.viewer --condition=None -q >/dev/null && ok "izin terpasang" || gagal "izin belum terpasang: pastikan masuk dengan akun Google pemilik proyek"

echo "2. Menyambungkan anggaran"
gcloud pubsub topics describe anggaran-mq >/dev/null 2>&1 || gcloud pubsub topics create anggaran-mq -q >/dev/null 2>&1
BA=$(gcloud billing projects describe "$P" --format='value(billingAccountName)' 2>/dev/null | sed 's#billingAccounts/##')
if [ -z "$BA" ]; then gagal "akun penagihan tidak terbaca"; else
  DAFTAR=$(gcloud billing budgets list --billing-account="$BA" --format='value(name)' 2>/dev/null)
  N=$(echo "$DAFTAR" | grep -c .)
  if [ "$N" = 0 ]; then gagal "belum ada anggaran: buat dulu di Billing → Budgets & alerts, lalu jalankan lagi"
  else
    [ "$N" -gt 1 ] && echo "  Ada $N anggaran; yang disambungkan hanya yang pertama."
    B=$(echo "$DAFTAR" | head -1)
    gcloud billing budgets update "$B" --notifications-rule-pubsub-topic="projects/$P/topics/anggaran-mq" -q >/dev/null && ok "anggaran tersambung" || gagal "anggaran belum tersambung"
  fi
fi
echo "Selesai. Buka aplikasi: Data Master → Pantauan Aplikasi → Biaya (angka muncul paling lama 3 jam lagi)."
