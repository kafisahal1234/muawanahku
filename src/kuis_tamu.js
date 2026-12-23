// Sambungan ke identitas tamu (nama + rentang umur). Diisi oleh berkas identitas tamu lewat pasangIdentitas; tanpa itu kuis memakai isiannya sendiri.
let _baca = null;
export const pasangIdentitas = f => { _baca = f; };
/** { nama, gol } atau null */
export const identitasTamu = () => { try { return (_baca && _baca()) || null; } catch (e) { return null; } };
