# Sample files (all fictional)

| File | Purpose |
|---|---|
| Fictional_Demo_Screening_Report.pdf | Fictional practice report (4 candidates, multi-page candidate, embedded instruction, listing dates). Loaded automatically by "Explore four similar names". |
| Test_Multi_Candidate_Page.pdf | Several candidates on one page, inline fields, reversed name, listing date. Customer to try: John Example, DOB 1970-02-20. |
| Test_Wrong_Candidate_Count.pdf | Report claims 20 matches but contains 2 → count-mismatch warning. |
| Test_Embedded_Instructions.pdf | Prompt-injection text → flagged and ignored. |
| Test_Scanned_Report.pdf | Image-only page → OCR (if Tesseract installed) or manual-review warning. |
| Test_Corporate_Entity.pdf | Corporate candidate with registration number and LEI. Customer to try: Example Shell Trading Ltd, LEI 5493001KJTIIGC8Y1R12. |
| XM_Fictional_Match_Demo.pdf, Fictional_Screening_Report.pdf | Samples from v0.30 (kept for regression testing). |
| Fictional_Candidate_Profile_for_Criteria.pdf + Example_Client_Criteria.txt | Client Criteria Check demo: paste the criteria, select the PDF. Expected: 3 years → Matches (p.1); CySEC certificate → Matches; ICA diploma → Insufficient (only applied); not a PEP → Matches; team leadership → Insufficient (“Experienced”, no number); Greek → Matches; French → Insufficient; 10 years as risk analyst → Does not match. |
| Fictional_Bulk_Test.csv | Bulk sanctions screening sample (two fictional rows + one public reference bank). |

Regenerate with `python tools/make_samples.py`. No real person or provider output is represented.
