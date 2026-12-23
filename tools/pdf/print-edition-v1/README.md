# Print edition v1

Original A4 landscape learning assets for chapter 1, approved 2026-12-23. Five six-page lesson sheets, plus separate 18-page handbook and workbook. Existing PDF addresses remain stable; the previous seven PDFs are archived under `learn/horizon/print-archive-v0/`. No learning-progress keys or access policy changed.

Regenerate in a separate output directory with Python 3 and ReportLab:

```sh
python tools/pdf/print-edition-v1/generate.py ./generated-print
```

The bundled fonts are licensed under SIL OFL; see the license in each font directory. The approved PDF bytes, names, and sizes are recorded in `curriculum/print-edition-v1.json`. Do not regenerate or replace approved files without review. The official cover previews are renders of page one. Book section starts: 3, 6, 9, 12, 15. Workbook section starts: 3, 5, 7, 9, 11; guided solutions: 14–18.
