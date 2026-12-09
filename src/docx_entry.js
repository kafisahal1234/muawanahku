// Paket pembuat Word (.docx), dimuat hanya saat mengunduh
import * as docx from "docx";
import { TTF } from "../vendor/pdf_ttf.js";
window.MKDOCX = docx;
// v6.53: huruf Montserrat (OFL) ditanam di Word agar sama dengan PDF & pratinjau aplikasi
window.MKDOCX_HURUF = TTF;
