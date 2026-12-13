"""Reusable document helpers for the QuickMenu QR final report.

The report is generated twice: the first pass collects figure and table
captions, and the second pass writes the front matter with accurate lists.
"""

from __future__ import annotations

import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

NAVY = RGBColor(0x1F, 0x38, 0x64)
BLUE = RGBColor(0x2E, 0x54, 0x96)
GREY = RGBColor(0x59, 0x59, 0x59)
HEADER_FILL = "1F3864"
ZEBRA_FILL = "EFF3F9"
CODE_FILL = "F4F4F4"


def _set_run_font(run, name="Times New Roman", size=None, bold=None, italic=None, color=None):
    run.font.name = name
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    rfonts.set(qn("w:ascii"), name)
    rfonts.set(qn("w:hAnsi"), name)
    rfonts.set(qn("w:eastAsia"), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if color is not None:
        run.font.color.rgb = color


def _shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    shd.set(qn("w:val"), "clear")
    tc_pr.append(shd)


def _cell_margins(table, top=60, bottom=60, left=90, right=90):
    tbl_pr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for side, value in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:w"), str(value))
        el.set(qn("w:type"), "dxa")
        mar.append(el)
    tbl_pr.append(mar)


def _field(paragraph, instruction, placeholder="1"):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = instruction
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = placeholder
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(separate)
    run._r.append(text)
    run._r.append(end)


class Report:
    def __init__(self):
        self.doc = Document()
        self.figures: list[str] = []
        self.tables: list[str] = []
        self._setup()

    # ------------------------------------------------------------------ setup
    def _setup(self):
        doc = self.doc
        section = doc.sections[0]
        section.page_width = Cm(21.0)
        section.page_height = Cm(29.7)
        section.left_margin = Cm(2.54)
        section.right_margin = Cm(2.54)
        section.top_margin = Cm(2.54)
        section.bottom_margin = Cm(2.54)
        section.header_distance = Cm(1.2)
        section.footer_distance = Cm(1.2)

        styles = doc.styles
        normal = styles["Normal"]
        normal.font.name = "Times New Roman"
        normal.font.size = Pt(12)
        normal.paragraph_format.line_spacing = 1.5
        normal.paragraph_format.space_after = Pt(6)
        normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        rpr = normal.element.get_or_add_rPr()
        rfonts = rpr.find(qn("w:rFonts"))
        if rfonts is None:
            rfonts = OxmlElement("w:rFonts")
            rpr.append(rfonts)
        for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
            rfonts.set(qn(attr), "Times New Roman")

        h1 = styles["Heading 1"]
        h1.font.name = "Times New Roman"
        h1.font.size = Pt(16)
        h1.font.bold = True
        h1.font.color.rgb = NAVY
        h1.paragraph_format.space_before = Pt(6)
        h1.paragraph_format.space_after = Pt(12)
        h1.paragraph_format.keep_with_next = True
        h1.paragraph_format.line_spacing = 1.2

        h2 = styles["Heading 2"]
        h2.font.name = "Times New Roman"
        h2.font.size = Pt(13)
        h2.font.bold = True
        h2.font.color.rgb = BLUE
        h2.paragraph_format.space_before = Pt(14)
        h2.paragraph_format.space_after = Pt(6)
        h2.paragraph_format.keep_with_next = True
        h2.paragraph_format.line_spacing = 1.2

        h3 = styles["Heading 3"]
        h3.font.name = "Times New Roman"
        h3.font.size = Pt(12)
        h3.font.bold = True
        h3.font.italic = True
        h3.font.color.rgb = RGBColor(0x33, 0x33, 0x33)
        h3.paragraph_format.space_before = Pt(10)
        h3.paragraph_format.space_after = Pt(4)
        h3.paragraph_format.keep_with_next = True

        caption = styles["Caption"]
        caption.font.name = "Times New Roman"
        caption.font.size = Pt(9.5)
        caption.font.italic = True
        caption.font.color.rgb = GREY
        caption.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
        caption.paragraph_format.space_before = Pt(2)
        caption.paragraph_format.space_after = Pt(10)
        caption.paragraph_format.line_spacing = 1.0

        for name in ("List Bullet", "List Number"):
            st = styles[name]
            st.font.name = "Times New Roman"
            st.font.size = Pt(12)
            st.paragraph_format.line_spacing = 1.5
            st.paragraph_format.space_after = Pt(3)
            st.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

        props = doc.core_properties
        props.title = "QuickMenu QR: Dynamic Multi-Language Restaurant Menu and Ordering System"
        props.author = "Muhammad Haroon (24-ST-006)"
        props.subject = "Final Year Project Report (Project #031)"
        props.keywords = "QR menu, restaurant ordering, multi-tenant, PWA, PostgreSQL, Next.js"
        props.comments = "Department of Software Engineering Technology, Punjab Tianjin University of Technology"

    # --------------------------------------------------------------- rich text
    def _rich(self, paragraph, text, size=None, color=None, base_bold=False):
        pattern = re.compile(r"(\*\*.+?\*\*|`.+?`)")
        for part in pattern.split(text):
            if not part:
                continue
            if part.startswith("**") and part.endswith("**"):
                run = paragraph.add_run(part[2:-2])
                _set_run_font(run, size=size, bold=True, color=color)
            elif part.startswith("`") and part.endswith("`"):
                run = paragraph.add_run(part[1:-1])
                _set_run_font(run, name="Consolas", size=(size - 1 if size else 10), color=RGBColor(0x7A, 0x1F, 0x1F))
            else:
                run = paragraph.add_run(part)
                _set_run_font(run, size=size, bold=base_bold, color=color)

    # --------------------------------------------------------------- structure
    def _field(self, paragraph, instruction, placeholder="1"):
        _field(paragraph, instruction, placeholder)

    def h1(self, text, new_page=True):
        if new_page:
            self.doc.add_page_break()
        p = self.doc.add_heading(text, level=1)
        return p

    def h2(self, text):
        return self.doc.add_heading(text, level=2)

    def h3(self, text):
        return self.doc.add_heading(text, level=3)

    def p(self, text, bold=False, size=None, align=None, space_after=6, italic=False):
        para = self.doc.add_paragraph()
        self._rich(para, text, size=size, base_bold=bold)
        if italic:
            for run in para.runs:
                run.italic = True
        if align == "center":
            para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        elif align == "left":
            para.alignment = WD_ALIGN_PARAGRAPH.LEFT
        para.paragraph_format.space_after = Pt(space_after)
        return para

    def bullet(self, text, size=None):
        para = self.doc.add_paragraph(style="List Bullet")
        self._rich(para, text, size=size)
        return para

    def bullets(self, items):
        for item in items:
            self.bullet(item)

    def numbered(self, items):
        for index, item in enumerate(items, start=1):
            para = self.doc.add_paragraph()
            para.paragraph_format.left_indent = Cm(0.9)
            para.paragraph_format.first_line_indent = Cm(-0.9)
            para.paragraph_format.space_after = Pt(3)
            para.paragraph_format.line_spacing = 1.5
            para.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
            marker = para.add_run(f"{index}.  ")
            _set_run_font(marker, size=12)
            self._rich(para, item)

    def page_break(self):
        self.doc.add_page_break()

    # ----------------------------------------------------------------- tables
    def table(self, caption, headers, rows, widths=None, font_size=9, first_col_bold=False):
        if caption:
            self.tables.append(caption)
            cp = self.doc.add_paragraph(style="Caption")
            self._rich(cp, caption, size=9.5)
        table = self.doc.add_table(rows=1, cols=len(headers))
        table.style = "Table Grid"
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.autofit = False
        _cell_margins(table)

        tbl_pr = table._tbl.tblPr
        layout = OxmlElement("w:tblLayout")
        layout.set(qn("w:type"), "fixed")
        tbl_pr.append(layout)

        header = table.rows[0]
        tr_pr = header._tr.get_or_add_trPr()
        repeat = OxmlElement("w:tblHeader")
        repeat.set(qn("w:val"), "true")
        tr_pr.append(repeat)
        for i, value in enumerate(headers):
            cell = header.cells[i]
            cell.text = ""
            para = cell.paragraphs[0]
            para.alignment = WD_ALIGN_PARAGRAPH.LEFT
            para.paragraph_format.space_after = Pt(0)
            para.paragraph_format.line_spacing = 1.0
            run = para.add_run(str(value))
            _set_run_font(run, size=font_size, bold=True, color=RGBColor(0xFF, 0xFF, 0xFF))
            _shade(cell, HEADER_FILL)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

        for r_index, row in enumerate(rows):
            cells = table.add_row().cells
            row_pr = table.rows[-1]._tr.get_or_add_trPr()
            cant = OxmlElement("w:cantSplit")
            row_pr.append(cant)
            for c_index, value in enumerate(row):
                cell = cells[c_index]
                cell.text = ""
                cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
                para = cell.paragraphs[0]
                para.paragraph_format.space_after = Pt(0)
                para.paragraph_format.line_spacing = 1.0
                para.alignment = WD_ALIGN_PARAGRAPH.LEFT
                self._rich(para, str(value), size=font_size)
                if first_col_bold and c_index == 0:
                    for run in para.runs:
                        run.bold = True
                if r_index % 2 == 1:
                    _shade(cell, ZEBRA_FILL)

        total_width = Cm(15.9)
        if widths is None:
            widths = [1.0 / len(headers)] * len(headers)
        total_fraction = sum(widths)
        for row in table.rows:
            for i, cell in enumerate(row.cells):
                cell.width = Cm(total_width.cm * widths[i] / total_fraction)
        spacer = self.doc.add_paragraph()
        spacer.paragraph_format.space_after = Pt(2)
        spacer.paragraph_format.line_spacing = 1.0
        return table

    # ---------------------------------------------------------------- figures
    def figure(self, path, caption, width_in=5.6):
        self.figures.append(caption)
        para = self.doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        para.paragraph_format.space_before = Pt(4)
        para.paragraph_format.space_after = Pt(2)
        run = para.add_run()
        run.add_picture(str(path), width=Inches(width_in))
        cp = self.doc.add_paragraph(style="Caption")
        self._rich(cp, caption, size=9.5)

    def code(self, text, size=8):
        para = self.doc.add_paragraph()
        para.paragraph_format.line_spacing = 1.0
        para.paragraph_format.space_before = Pt(2)
        para.paragraph_format.space_after = Pt(8)
        para.paragraph_format.left_indent = Cm(0.3)
        para.alignment = WD_ALIGN_PARAGRAPH.LEFT
        para.paragraph_format.keep_together = True
        p_pr = para._p.get_or_add_pPr()
        shd = OxmlElement("w:shd")
        shd.set(qn("w:fill"), CODE_FILL)
        shd.set(qn("w:val"), "clear")
        p_pr.append(shd)
        lines = text.strip("\n").split("\n")
        for index, line in enumerate(lines):
            run = para.add_run(line)
            _set_run_font(run, name="Consolas", size=size)
            if index < len(lines) - 1:
                run.add_break()

    def reference(self, text):
        para = self.doc.add_paragraph()
        para.paragraph_format.left_indent = Cm(1.0)
        para.paragraph_format.first_line_indent = Cm(-1.0)
        para.paragraph_format.space_after = Pt(4)
        para.paragraph_format.line_spacing = 1.15
        para.alignment = WD_ALIGN_PARAGRAPH.LEFT
        self._rich(para, text, size=11)

    # ------------------------------------------------------------ front matter
    def fm_heading(self, text, space_before=0):
        para = self.doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        para.paragraph_format.space_before = Pt(space_before)
        para.paragraph_format.space_after = Pt(18)
        para.paragraph_format.keep_with_next = True
        run = para.add_run(text)
        _set_run_font(run, size=17, bold=True, color=NAVY)
        return para

    def cover(self):
        for _ in range(2):
            self.doc.add_paragraph()
        for text, size, bold, space in (
            ("PUNJAB TIANJIN UNIVERSITY OF TECHNOLOGY", 16, True, 4),
            ("Department of Software Engineering Technology", 13, False, 48),
        ):
            para = self.doc.add_paragraph()
            para.alignment = WD_ALIGN_PARAGRAPH.CENTER
            para.paragraph_format.space_after = Pt(space)
            run = para.add_run(text)
            _set_run_font(run, size=size, bold=bold, color=NAVY)

        para = self.doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        para.paragraph_format.space_after = Pt(10)
        run = para.add_run("QuickMenu QR")
        _set_run_font(run, size=30, bold=True, color=NAVY)

        para = self.doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        para.paragraph_format.space_after = Pt(26)
        run = para.add_run("Dynamic Multi-Language Restaurant Menu and Ordering System")
        _set_run_font(run, size=16, bold=True, color=BLUE)

        para = self.doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        para.paragraph_format.space_after = Pt(4)
        run = para.add_run("Final Year Project Report")
        _set_run_font(run, size=14, bold=True)

        para = self.doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        para.paragraph_format.space_after = Pt(40)
        run = para.add_run("Project #031  |  Course: Project 1 (Lab)")
        _set_run_font(run, size=12, italic=True, color=GREY)

        details = [
            ("Submitted by", "Muhammad Haroon"),
            ("Roll No.", "24-ST-006"),
            ("Department", "Software Engineering Technology"),
            ("Supervisor", "Dr. Zaigham Mushtaq"),
            ("Submission date", "December 2026"),
        ]
        table = self.doc.add_table(rows=0, cols=2)
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.autofit = False
        for label, value in details:
            cells = table.add_row().cells
            cells[0].width = Cm(5.2)
            cells[1].width = Cm(8.4)
            p0 = cells[0].paragraphs[0]
            p0.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            p0.paragraph_format.space_after = Pt(4)
            r0 = p0.add_run(label + ": ")
            _set_run_font(r0, size=12, bold=True)
            p1 = cells[1].paragraphs[0]
            p1.paragraph_format.space_after = Pt(4)
            r1 = p1.add_run(value)
            _set_run_font(r1, size=12)

        self.page_break()

    def front_matter(self, figures, tables):
        self.cover()

        self.fm_heading("Certificate")
        self.p(
            "This is to certify that the final year project report entitled "
            "**QuickMenu QR: Dynamic Multi-Language Restaurant Menu and Ordering System** "
            "has been prepared by **Muhammad Haroon (Roll No. 24-ST-006)** of the Department of "
            "Software Engineering Technology, Punjab Tianjin University of Technology, in partial "
            "fulfilment of the requirements of the course Project 1 (Lab).",
            align="left",
        )
        self.p(
            "The report describes original work carried out under my supervision. The software "
            "artefacts, test evidence and documents referenced in this report were inspected and "
            "found consistent with the submitted codebase.",
            align="left",
        )
        self.p("It is recommended for evaluation and presentation.", align="left")
        self.doc.add_paragraph()
        table = self.doc.add_table(rows=2, cols=3)
        table.autofit = True
        labels = [
            ("_______________________", "_______________________", "_______________________"),
            ("Supervisor\nDr. Zaigham Mushtaq", "Head of Department", "External Examiner"),
        ]
        for r, values in enumerate(labels):
            for c, value in enumerate(values):
                cell = table.rows[r].cells[c]
                cell.text = ""
                para = cell.paragraphs[0]
                para.alignment = WD_ALIGN_PARAGRAPH.CENTER
                run = para.add_run(value)
                _set_run_font(run, size=10.5, bold=(r == 1))
        self.page_break()

        self.fm_heading("Declaration")
        self.p(
            "I declare that this report and the project it describes are my own work, carried out "
            "under the supervision of Dr. Zaigham Mushtaq, except where sources are cited. This work "
            "has not been submitted for any other degree or course.",
            align="left",
        )
        self.p(
            "I further declare that the results reported in Chapter 6 are the results of tests that I "
            "ran on this codebase, and that measurements which could not be completed in the available "
            "environment are explicitly marked as not verified or pending. No pilot data or usability "
            "score has been invented.",
            align="left",
        )
        self.p(
            "**AI-assistance disclosure.** AI assistants were used during the project as engineering "
            "aids: to draft and review documentation, propose code structure, generate scaffolding and "
            "tests, and help debug failures. Every AI-generated artefact was reviewed, executed and "
            "tested by me; test numbers and measurements in this report come from the repository and are "
            "reproducible with the commands in Appendix D. A detailed disclosure is provided in Appendix H.",
            align="left",
        )
        self.doc.add_paragraph()
        self.p("Signature: ______________________________          Date: __________________", align="left")
        self.page_break()

        self.fm_heading("Acknowledgements")
        self.p(
            "I am grateful to my supervisor, Dr. Zaigham Mushtaq, for his guidance, patience and "
            "constructive criticism throughout the project, and to the faculty of the Department of "
            "Software Engineering Technology for the reviews that shaped the requirements, architecture "
            "and testing strategy.",
        )
        self.p(
            "I thank the cafe owners, kitchen staff and customers who took part in the Week 1 interviews "
            "and the supervised walkthroughs. Their descriptions of reprinting costs, language barriers "
            "and order miscommunication defined the scope of this work. I also thank the open-source "
            "communities behind Next.js, Express, PostgreSQL, Socket.IO, pg-boss and the other libraries "
            "used here.",
        )
        self.p(
            "Finally, I thank my family and friends for their support during the long testing and "
            "documentation phases of the project.",
        )
        self.page_break()

        self.fm_heading("Abstract")
        self.p(
            "Cafes and restaurants spend money and time reprinting paper menus whenever prices change, "
            "and they struggle to serve customers who speak other languages or to show which dishes are "
            "out of stock. This project presents QuickMenu QR, a web-based, multi-tenant digital menu and "
            "ordering system. Customers scan a QR code on a table, browse a translated menu on their own "
            "phone without installing an app, filter dishes by dietary needs and allergens, and send an "
            "order that appears live on a kitchen screen. Owners manage menus, prices, availability, "
            "tables, staff and analytics through a role-protected dashboard.",
        )
        self.p(
            "The system uses a three-tier architecture: a Next.js progressive web app, a stateless "
            "Node.js and Express API with Socket.IO, and PostgreSQL, with Cloudinary for images and "
            "Google Gemini for translation. It was specified with an IEEE 830 requirements document, "
            "designed with a 12-table relational schema and a 50-operation REST API, and implemented with "
            "automated tests, security controls and fallbacks for external services.",
        )
        self.p(
            "The final build passes **290 automated unit and integration tests** and **5 Playwright "
            "end-to-end flows**, with **96.05% statement coverage** of the API and **100% coverage of the "
            "order domain**, and it passes **16 of 16 smoke-test steps**. On a local production build "
            "the API p95 was **90.6 ms** (target 300 ms), a new order reached the kitchen screen with a "
            "p95 of **46.1 ms** (target 2 s), and **500 concurrent customer sessions with 25 kitchen "
            "sockets completed with 0% errors**. Tenant-isolation, lockout, idempotency and rate-limit "
            "tests pass. A two-week pilot protocol and survey kit were prepared for five restaurants, "
            "but the formal pilot, cloud deployment and System Usability Scale survey were not completed "
            "before submission; these are reported honestly as pending work rather than as achieved results.",
        )
        self.p(
            "**Keywords:** QR menu, restaurant ordering, multi-tenant, progressive web app, real-time, "
            "PostgreSQL, Next.js, role-based access control, idempotency.",
            align="left",
        )
        self.page_break()

        self.fm_heading("Table of Contents")
        para = self.doc.add_paragraph()
        self._field(para, 'TOC \\o "1-3" \\h \\z \\u', "Right-click and choose Update Field to build the table of contents.")
        self.p(
            "The table of contents is a Word field. After opening the document, select all (Ctrl+A) and "
            "press F9, or right-click the field and choose **Update Field**, to fill in headings and page numbers.",
            size=10,
            italic=True,
            align="left",
        )
        self.page_break()

        self.fm_heading("List of Figures")
        for i, caption in enumerate(figures, start=1):
            para = self.doc.add_paragraph()
            para.paragraph_format.left_indent = Cm(1.0)
            para.paragraph_format.first_line_indent = Cm(-1.0)
            para.paragraph_format.space_after = Pt(3)
            para.paragraph_format.line_spacing = 1.1
            para.alignment = WD_ALIGN_PARAGRAPH.LEFT
            self._rich(para, caption, size=10.5)
        if not figures:
            self.p("No figures were included.", align="left")

        self.page_break()
        self.fm_heading("List of Tables")
        for caption in tables:
            para = self.doc.add_paragraph()
            para.paragraph_format.left_indent = Cm(1.0)
            para.paragraph_format.first_line_indent = Cm(-1.0)
            para.paragraph_format.space_after = Pt(3)
            para.paragraph_format.line_spacing = 1.1
            para.alignment = WD_ALIGN_PARAGRAPH.LEFT
            self._rich(para, caption, size=10.5)
        if not tables:
            self.p("No tables were included.", align="left")

    def start_body(self):
        section = self.doc.add_section(WD_SECTION.NEW_PAGE)
        section.left_margin = Cm(2.54)
        section.right_margin = Cm(2.54)
        section.top_margin = Cm(2.54)
        section.bottom_margin = Cm(2.54)

        sect_pr = section._sectPr
        pg_num = OxmlElement("w:pgNumType")
        pg_num.set(qn("w:start"), "1")
        sect_pr.append(pg_num)

        header = section.header
        header.is_linked_to_previous = False
        hp = header.paragraphs[0]
        hp.text = ""
        hp.paragraph_format.space_after = Pt(2)
        hp.paragraph_format.line_spacing = 1.0
        header_style = self.doc.styles["Header"]
        header_style.paragraph_format.tab_stops.clear_all()
        hp.paragraph_format.tab_stops.clear_all()
        hp.paragraph_format.tab_stops.add_tab_stop(Cm(15.9), WD_TAB_ALIGNMENT.RIGHT)
        left = hp.add_run("QuickMenu QR  |  Final Year Project Report")
        _set_run_font(left, size=8.5, color=GREY)
        right = hp.add_run("\tMuhammad Haroon  (24-ST-006)")
        _set_run_font(right, size=8.5, color=GREY)
        p_pr = hp._p.get_or_add_pPr()
        borders = OxmlElement("w:pBdr")
        bottom = OxmlElement("w:bottom")
        bottom.set(qn("w:val"), "single")
        bottom.set(qn("w:sz"), "4")
        bottom.set(qn("w:space"), "4")
        bottom.set(qn("w:color"), "A6A6A6")
        borders.append(bottom)
        p_pr.append(borders)

        footer = section.footer
        footer.is_linked_to_previous = False
        fp = footer.paragraphs[0]
        fp.text = ""
        fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = fp.add_run("Page ")
        _set_run_font(run, size=9, color=GREY)
        self._field(fp, " PAGE ", "1")

    def save(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.doc.save(str(path))
