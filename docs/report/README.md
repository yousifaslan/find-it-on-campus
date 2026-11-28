# Report

- `report.html` — report source (edit this)
- `Find_It_On_Campus_Report_Group10.pdf` — the PDF to submit
- `calculations.py` / `calculations.txt` — every FPA, COCOMO, NPV/ROI and decision-matrix number
- `screenshots/` — app screenshots used in 5.12

Rebuild the PDF after editing (macOS, Google Chrome):

```bash
cd docs/report && "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --print-to-pdf="Find_It_On_Campus_Report_Group10.pdf" "file://$PWD/report.html"
```

Still to fill (yellow boxes): survey results in 5.4 and 5.10, and the survey screenshot in Appendix A.
