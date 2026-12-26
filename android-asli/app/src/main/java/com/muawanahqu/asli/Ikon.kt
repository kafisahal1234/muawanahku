package com.muawanahqu.asli

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser

fun warnaMenu(nama: String): List<Color> = (WARNA[nama] ?: WARNA.getValue("emerald")).map { Color(it) }

private fun warnaHex(h: String) = Color(("FF" + h.removePrefix("#").let { if (it.length == 3) it.flatMap { c -> listOf(c, c) }.joinToString("") else it }).toLong(16))

/** Ikon berwarna yang sama dengan aplikasi web (src/ikon.js), digambar pada kanvas 24×24. */
@Composable
fun IkonMenu(nama: String, warna: String, modifier: Modifier) {
    val lapis = remember(nama) {
        IKON[nama].orEmpty().map { it to PathParser().parsePathString(it.d).toPath() }
    }
    val (utama, gelap) = warnaMenu(warna)
    Canvas(modifier) {
        scale(size.width / 24f, size.height / 24f, pivot = androidx.compose.ui.geometry.Offset.Zero) {
            lapis.forEach { (l, path: Path) ->
                fun garis(c: Color, tebal: Float) = drawPath(path, c, style = Stroke(tebal, cap = StrokeCap.Round, join = StrokeJoin.Round))
                when {
                    l.jenis == "w" -> garis(Color.White, 1.9f)
                    l.jenis == "s" -> garis(gelap, 1.9f)
                    l.jenis == "gs" -> garis(Color(0xFFF2B12B), 1.9f)
                    l.jenis.startsWith("~") -> garis(warnaHex(l.jenis.drop(1)), l.tebal)
                    l.jenis.startsWith("#") -> drawPath(path, warnaHex(l.jenis))
                    else -> drawPath(path, when (l.jenis) { "a" -> utama; "b" -> gelap; else -> Color(0xFFF6B92E) })
                }
            }
        }
    }
}
