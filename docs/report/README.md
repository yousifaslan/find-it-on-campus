# Report

- `report.html` — report source (edit this)
- `Find_It_On_Campus_Report_Group10.pdf` — the PDF to submit
- `calculations.py` / `calculations.txt` — every FPA, COCOMO, NPV/ROI and decision-matrix number
- `screenshots/` — app screenshots used in 5.12
- `survey/survey_responses.csv` — the 16 anonymous survey responses (exported from Google Forms) used in 5.4 and Appendix A

Rebuild the PDF after editing (macOS, Google Chrome):

```bash
cd docs/report && "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --print-to-pdf="Find_It_On_Campus_Report_Group10.pdf" "file://$PWD/report.html"
```
