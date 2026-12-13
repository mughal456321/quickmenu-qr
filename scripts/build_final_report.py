"""Build the QuickMenu QR final report as a Word document.

Usage:
    python scripts/build_final_report.py
"""

from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from report_lib import Report  # noqa: E402
import report_body_1  # noqa: E402
import report_body_2  # noqa: E402
import report_body_3  # noqa: E402


def build_body(report):
    report_body_1.build(report)
    report_body_2.build(report)
    report_body_3.build(report)


def main():
    # First pass: collect the exact figure and table captions.
    first = Report()
    build_body(first)

    # Second pass: write the front matter with accurate lists, then the body.
    report = Report()
    report.front_matter(first.figures, first.tables)
    report.start_body()
    build_body(report)

    out = Path(__file__).resolve().parents[1] / "docs" / "deliverables" / "QuickMenuQR_Final_Report.docx"
    report.save(out)
    print(f"Wrote {out}")
    print(f"Figures: {len(report.figures)}  Tables: {len(report.tables)}")


if __name__ == "__main__":
    main()
