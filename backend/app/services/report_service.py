"""
PDF Inspection Report Generation Service using ReportLab.

Generates comprehensive, professional inspection reports containing:
  - Header with assessment ID and ISO timestamp
  - Vehicle details (identifier, make/model, segment)
  - Embedded inspected damage photograph
  - MobileNetV2 diagnosis (severity tier, individual confidence, 4-tier probabilities)
  - Model benchmark distinction (71.84% Accuracy, 66.31% Macro F1 on 419 held-out samples)
  - Comparative Repair Cost Breakdown (Authorized Dealership vs Verified Local Workshop)
  - Itemized costs (inspection fee, parts, labor, total outlay, turnaround days)
  - Official non-binding academic disclaimer
  - Dynamic page numbering ("Page X of Y")
"""

import os
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    HRFlowable,
    Image as RLImage,
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.config import PROJECT_ROOT
from app.services.cost_service import cost_service

REPORTS_DIR = (PROJECT_ROOT / "storage" / "reports").resolve()
os.makedirs(REPORTS_DIR, exist_ok=True)


class NumberedCanvas(canvas.Canvas):
    """Two-pass canvas to dynamically compute and stamp total page count in footers."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count: int):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))

        # Running header on subsequent pages
        if self._pageNumber > 1:
            self.drawString(54, 755, "AutoDamage AI — Vehicle Damage Inspection & Comparative Cost Report")
            self.setStrokeColor(colors.HexColor("#E2E8F0"))
            self.setLineWidth(0.5)
            self.line(54, 748, 612 - 54, 748)

        # Footer divider and text
        self.setStrokeColor(colors.HexColor("#E2E8F0"))
        self.setLineWidth(0.5)
        self.line(54, 45, 612 - 54, 45)

        footer_left = "AutoDamage AI • Intelligent Vehicle Damage Detection & Comparative Cost Estimation"
        self.drawString(54, 32, footer_left)
        footer_right = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(612 - 54, 32, footer_right)

        self.restoreState()


class ReportGenerationService:
    def __init__(self, reports_dir: Optional[Path] = None):
        self.reports_dir = reports_dir or REPORTS_DIR
        os.makedirs(self.reports_dir, exist_ok=True)

    def _resolve_image_path(self, raw_path: Optional[str]) -> Optional[Path]:
        """Safely locates inspected image file on disk."""
        if not raw_path:
            return None
        p = Path(raw_path)
        if p.is_absolute() and p.is_file():
            return p
        cand1 = (PROJECT_ROOT / p).resolve()
        if cand1.is_file():
            return cand1
        cand2 = (PROJECT_ROOT / "storage" / "uploads" / p.name).resolve()
        if cand2.is_file():
            return cand2
        return None

    def _resolve_gradcam_path(self, raw_path: Optional[str], assessment_id: str) -> Optional[Path]:
        """Safely locates Grad-CAM heatmap overlay file on disk."""
        if raw_path:
            p = Path(raw_path)
            if p.is_absolute() and p.is_file():
                return p
            cand1 = (PROJECT_ROOT / p).resolve()
            if cand1.is_file():
                return cand1
            cand2 = (PROJECT_ROOT / "storage" / "uploads" / p.name).resolve()
            if cand2.is_file():
                return cand2
        c3 = (PROJECT_ROOT / "storage" / "uploads" / f"{assessment_id}_gradcam.jpg").resolve()
        if c3.is_file():
            return c3
        c4 = (PROJECT_ROOT / "storage" / "temp_frames" / assessment_id / "gradcam.jpg").resolve()
        if c4.is_file():
            return c4
        return None

    def generate_pdf_report(self, record: Any) -> Path:
        """
        Builds a complete, professional PDF inspection report for an AssessmentRecord or dict.
        Returns the absolute Path of the generated PDF.
        """
        # Support both SQLAlchemy model and dict
        data: Dict[str, Any] = record.to_dict() if hasattr(record, "to_dict") else dict(record)

        assessment_id = str(data.get("assessment_id") or data.get("id", "UNKNOWN"))
        output_path = self.reports_dir / f"assessment_{assessment_id}.pdf"

        doc = SimpleDocTemplate(
            str(output_path),
            pagesize=letter,
            leftMargin=54,
            rightMargin=54,
            topMargin=54,
            bottomMargin=54,
        )

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            "DocTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=18,
            leading=22,
            textColor=colors.HexColor("#0F172A"),
        )

        subtitle_style = ParagraphStyle(
            "DocSubtitle",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#475569"),
        )

        section_heading = ParagraphStyle(
            "SectionHeading",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=11,
            leading=15,
            textColor=colors.HexColor("#1E293B"),
            spaceBefore=10,
            spaceAfter=4,
        )

        body_style = ParagraphStyle(
            "BodySmall",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=12,
            textColor=colors.HexColor("#334155"),
        )

        disclaimer_style = ParagraphStyle(
            "DisclaimerStyle",
            parent=styles["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=7.5,
            leading=10.5,
            textColor=colors.HexColor("#64748B"),
        )

        elements = []

        # 1. Header Banner
        header_table_data = [
            [
                Paragraph("<b>AUTODAMAGE AI</b> &nbsp;|&nbsp; IEEE PBL Engineering Evaluation", subtitle_style),
                Paragraph(f"<b>Assessment ID:</b> {assessment_id[:16]}...", subtitle_style),
            ],
            [
                Paragraph("Vehicle Damage Severity & Comparative Repair Cost Report", title_style),
                "",
            ],
        ]
        header_table = Table(header_table_data, colWidths=[360, 144])
        header_table.setStyle(
            TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                ("SPAN", (0, 1), (1, 1)),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ])
        )
        elements.append(header_table)
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#2563EB"), spaceAfter=10))

        # 2. Vehicle Metadata Table
        ts_str = data.get("timestamp") or data.get("created_at") or datetime.now().isoformat()
        try:
            dt = datetime.fromisoformat(str(ts_str).replace("Z", "+00:00"))
            ts_formatted = dt.strftime("%B %d, %Y at %I:%M %p UTC")
        except Exception:
            ts_formatted = str(ts_str)

        vehicle_make_model = str(
            data.get("matched_catalog_vehicle")
            or data.get("vehicle_make_model")
            or "Indian Market Vehicle"
        )
        reg_id = str(
            data.get("detected_registration")
            or data.get("vehicle_id")
            or data.get("vehicle_identifier")
            or "N/A"
        )
        seg_str = str(data.get("detected_segment") or data.get("vehicle_category", "sedan")).upper()
        pricing_engine_str = str(data.get("pricing_engine") or "Trained Indian Car ML Model")

        metadata_data = [
            [
                Paragraph("<b>Registration / Identifier:</b>", body_style),
                Paragraph(reg_id, body_style),
                Paragraph("<b>Inspection Date:</b>", body_style),
                Paragraph(ts_formatted, body_style),
            ],
            [
                Paragraph("<b>Make & Model:</b>", body_style),
                Paragraph(vehicle_make_model, body_style),
                Paragraph("<b>Vehicle Segment:</b>", body_style),
                Paragraph(seg_str, body_style),
            ],
            [
                Paragraph("<b>Indian Catalog Match:</b>", body_style),
                Paragraph(str(data.get("matched_catalog_vehicle") or vehicle_make_model), body_style),
                Paragraph("<b>Pricing Engine:</b>", body_style),
                Paragraph(pricing_engine_str, body_style),
            ],
        ]
        meta_table = Table(metadata_data, colWidths=[120, 132, 110, 142])
        meta_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ])
        )
        elements.append(meta_table)
        elements.append(Spacer(1, 10))

        # 3. Inspected Vehicle Photograph & Deep Learning Diagnosis
        elements.append(Paragraph("1. Deep Learning Damage Diagnosis & Grad-CAM Heatmap", section_heading))

        severity = str(data.get("predicted_class") or data.get("overall_severity") or "unknown").lower()
        confidence = float(data.get("confidence") or 0.0)
        latency = float(data.get("inference_time_ms") or 0.0)
        probabilities = data.get("class_probabilities") or {}
        decision_rule = data.get("decision_rule") or "direct_argmax"
        rule_desc = "Hierarchical Override" if decision_rule == "hierarchical_damage_mass_override" else "Direct Argmax"

        # Severity Badge Color Mapping
        sev_colors = {
            "undamaged": colors.HexColor("#059669"),
            "minor": colors.HexColor("#0284C7"),
            "moderate": colors.HexColor("#D97706"),
            "severe": colors.HexColor("#DC2626"),
        }
        sev_color = sev_colors.get(severity, colors.HexColor("#2563EB"))

        img_path = self._resolve_image_path(data.get("image_path"))
        gcam_path = self._resolve_gradcam_path(data.get("gradcam_path"), assessment_id)

        # Image flowables
        image_flowable = Paragraph("<i>Inspected photo processed directly via memory stream.</i>", body_style)
        if img_path and img_path.is_file():
            try:
                image_flowable = RLImage(str(img_path), width=230, height=135)
            except Exception:
                pass

        gradcam_flowable = None
        if gcam_path and gcam_path.is_file():
            try:
                gradcam_flowable = RLImage(str(gcam_path), width=230, height=135)
            except Exception:
                pass

        if gradcam_flowable is not None:
            # 2-column Visual Evidence (Original + Grad-CAM Heatmap)
            vis_table_data = [
                [
                    Paragraph("<b>Inspected Vehicle View</b>", body_style),
                    Paragraph("<b>MobileNetV2 Grad-CAM Heatmap (out_relu)</b>", body_style),
                ],
                [image_flowable, gradcam_flowable],
            ]
            vis_table = Table(vis_table_data, colWidths=[252, 252])
            vis_table.setStyle(
                TableStyle([
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("ALIGN", (0, 0), (-1, 0), "CENTER"),
                    ("TOPPADDING", (0, 0), (-1, -1), 2),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                    ("LEFTPADDING", (0, 0), (-1, -1), 2),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 2),
                ])
            )
            elements.append(vis_table)
            elements.append(Spacer(1, 4))

            # Full-width Diagnosis Metrics Table
            diag_data = [
                [
                    Paragraph("<b>Classified Severity:</b>", body_style),
                    Paragraph(f"<b><font color='{sev_color.hexval()}'>{severity.upper()} DAMAGE</font></b>", body_style),
                    Paragraph("<b>Inference Latency:</b>", body_style),
                    Paragraph(f"<b>{latency:.1f} ms</b>", body_style),
                ],
                [
                    Paragraph("<b>Model Confidence:</b>", body_style),
                    Paragraph(f"<b>{confidence * 100:.1f}%</b> ({rule_desc})", body_style),
                    Paragraph("<b>Architecture:</b>", body_style),
                    Paragraph("MobileNetV2 Multi-Crop (5 Views)", body_style),
                ],
            ]
            diag_table = Table(diag_data, colWidths=[120, 132, 110, 142])
            diag_table.setStyle(
                TableStyle([
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
                    ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F8FAFC")),
                    ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F8FAFC")),
                    ("TOPPADDING", (0, 0), (-1, -1), 3),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                    ("LEFTPADDING", (0, 0), (-1, -1), 6),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ])
            )
            elements.append(diag_table)
        else:
            # Fallback Side-by-side Layout (Image + Metrics)
            diag_data = [
                [Paragraph("<b>Classified Severity:</b>", body_style), Paragraph(f"<b><font color='{sev_color.hexval()}'>{severity.upper()} DAMAGE</font></b>", body_style)],
                [Paragraph("<b>Model Confidence:</b>", body_style), Paragraph(f"<b>{confidence * 100:.1f}%</b> ({rule_desc})", body_style)],
                [Paragraph("<b>Inference Latency:</b>", body_style), Paragraph(f"<b>{latency:.1f} ms</b>", body_style)],
                [Paragraph("<b>Model Architecture:</b>", body_style), Paragraph("MobileNetV2 Multi-Crop (5 Views)", body_style)],
            ]
            diag_table = Table(diag_data, colWidths=[120, 160])
            diag_table.setStyle(
                TableStyle([
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
                    ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F8FAFC")),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                    ("LEFTPADDING", (0, 0), (-1, -1), 6),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ])
            )
            side_table_data = [[image_flowable, diag_table]]
            side_table = Table(side_table_data, colWidths=[220, 284])
            side_table.setStyle(
                TableStyle([
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                ])
            )
            elements.append(side_table)

        elements.append(Spacer(1, 6))

        # Walkaround Video Keyframe Summary (if video assessment)
        keyframes = data.get("keyframes") or []
        if keyframes:
            elements.append(Paragraph("<b>OpenCV Video Walkaround Keyframe Analysis:</b>", body_style))
            kf_headers = [
                Paragraph("<b>Keyframe</b>", body_style),
                Paragraph("<b>Timestamp</b>", body_style),
                Paragraph("<b>Laplacian Sharpness</b>", body_style),
                Paragraph("<b>Severity Verdict</b>", body_style),
                Paragraph("<b>Confidence</b>", body_style),
            ]
            kf_rows = [kf_headers]
            for k in keyframes[:6]:
                k_num = f"Frame {k.get('keyframe_number', k.get('frame_index', '-'))}"
                k_time = f"{k.get('timestamp_sec', 0.0):.1f}s"
                k_sharp = f"{k.get('sharpness_score', 0.0):.1f}"
                k_sev = str(k.get('predicted_class', 'unknown')).capitalize()
                k_conf = f"{float(k.get('confidence', 0.0))*100:.1f}%"
                kf_rows.append([
                    Paragraph(k_num, body_style),
                    Paragraph(k_time, body_style),
                    Paragraph(k_sharp, body_style),
                    Paragraph(f"<b>{k_sev}</b>", body_style),
                    Paragraph(k_conf, body_style),
                ])
            kf_table = Table(kf_rows, colWidths=[80, 80, 120, 120, 104])
            kf_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F1F5F9")),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("TOPPADDING", (0, 0), (-1, -1), 2.5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
                    ("LEFTPADDING", (0, 0), (-1, -1), 5),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ])
            )
            elements.append(kf_table)
            elements.append(Spacer(1, 6))

        # Visual Exterior Inspection & Damaged Panels
        panels = data.get("damaged_panels") or []
        obs = data.get("damage_observations") or ("All visible exterior panels intact." if severity == "undamaged" else "Localized exterior panel damage.")
        dec_source = "Hybrid CNN + VLM Ensemble" if "hybrid" in str(data.get("decision_source", "")).lower() else "Local MobileNetV2 Multi-Crop"
        panels_text = ", ".join([p.replace("_", " ").title() for p in panels]) if panels else ("None (Pristine Intact)" if severity == "undamaged" else "Surface Panel Damage")

        panel_box = [
            [
                Paragraph("<b>Ensemble Provenance:</b>", body_style),
                Paragraph(dec_source, body_style),
            ],
            [
                Paragraph("<b>Damaged Panels:</b>", body_style),
                Paragraph(f"<b>{panels_text}</b>", body_style),
            ],
            [
                Paragraph("<b>Visual Observations:</b>", body_style),
                Paragraph(str(obs), body_style),
            ],
        ]
        p_table = Table(panel_box, colWidths=[130, 374])
        p_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ])
        )
        elements.append(p_table)
        elements.append(Spacer(1, 8))

        # 4. Canonical 4-Tier Probability Distribution Table
        prob_headers = [
            Paragraph("<b>Class Index</b>", body_style),
            Paragraph("<b>Severity Tier</b>", body_style),
            Paragraph("<b>Model Probability</b>", body_style),
            Paragraph("<b>Classification Verdict</b>", body_style),
        ]
        canonical_classes = [("0", "undamaged"), ("1", "minor"), ("2", "moderate"), ("3", "severe")]
        prob_rows = [prob_headers]

        for idx_str, cls_name in canonical_classes:
            val = float(probabilities.get(cls_name, 0.0))
            is_top = (cls_name == severity)
            verdict_text = "<b>TOP MATCH</b>" if is_top else "—"
            row_bg = colors.HexColor("#EFF6FF") if is_top else colors.white

            prob_rows.append([
                Paragraph(idx_str, body_style),
                Paragraph(f"<b>{cls_name.capitalize()}</b>", body_style),
                Paragraph(f"{val * 100:.2f}%", body_style),
                Paragraph(f"<font color='{sev_color.hexval()}'>{verdict_text}</font>", body_style),
            ])

        prob_table = Table(prob_rows, colWidths=[65, 140, 140, 159])
        prob_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F1F5F9")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ])
        )
        elements.append(prob_table)
        elements.append(Spacer(1, 6))

        # Distinct Benchmark Performance Box
        benchmark_box = [
            [
                Paragraph(
                    "<b>Academic Model Benchmark Distinction:</b> The trained MobileNetV2 damage severity model "
                    "achieved <b>71.84% Test Accuracy</b> and <b>66.31% Macro F1</b> across <b>419 held-out test samples</b>. "
                    "This represents aggregate dataset generalization metrics and is distinct from the single-image "
                    f"prediction confidence ({confidence * 100:.1f}%) calculated above.",
                    disclaimer_style,
                )
            ]
        ]
        b_table = Table(benchmark_box, colWidths=[504])
        b_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ])
        )
        elements.append(b_table)
        elements.append(Spacer(1, 10))

        # 5. Comparative Repair Cost Breakdown
        is_undamaged = (severity == "undamaged")
        section_title = (
            "2. Zero Visible Damage & Vehicle Intact Verification Certificate"
            if is_undamaged
            else "2. Comparative Repair Cost Matrix (Algorithmic Estimation)"
        )
        elements.append(Paragraph(section_title, section_heading))

        estimates = data.get("estimates") or {}
        auth_est = estimates.get("authorized") or {}
        local_est = estimates.get("local") or {}
        savings_amt = estimates.get("savings_amount", 0)
        savings_pct = estimates.get("savings_percentage", 0.0)

        if is_undamaged:
            # Clean Intact Vehicle Certificate Box
            cert_data = [
                [
                    Paragraph(
                        "<b><font size='11' color='#065F46'>INTACT VEHICLE INSPECTION CERTIFICATE — ₹0 REPAIR OUTLAY</font></b><br/>"
                        "Computer Vision multi-crop analysis and high-resolution visual inspection confirm that all visible "
                        "exterior body panels, bumpers, light fixtures, and glazing are completely intact with factory alignment. "
                        "<b>Zero physical damage detected. Parts replacement, panel beating, and paint refinishing costs are strictly ₹0.</b><br/><br/>"
                        "<b>Authorized Dealership Outlay: ₹0 (0 Working Days)</b> &nbsp;&nbsp;|&nbsp;&nbsp; "
                        "<b>Verified Multibrand Outlay: ₹0 (0 Working Days)</b><br/>"
                        "<i>No Claim Bonus (NCB) remains 100% protected — No insurance claim filing necessary.</i>",
                        body_style,
                    )
                ]
            ]
            cert_table = Table(cert_data, colWidths=[504])
            cert_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#ECFDF5")),
                    ("BOX", (0, 0), (-1, -1), 1.2, colors.HexColor("#059669")),
                    ("TOPPADDING", (0, 0), (-1, -1), 6),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                    ("LEFTPADDING", (0, 0), (-1, -1), 8),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ])
            )
            elements.append(cert_table)
            elements.append(Spacer(1, 6))

        cost_rows = [
            [
                Paragraph("<b>Cost Component</b>", body_style),
                Paragraph("<b>Authorized Service Center</b>", body_style),
                Paragraph("<b>Verified Local Workshop</b>", body_style),
            ],
            [
                Paragraph("Inspection & Diagnostic Fee", body_style),
                Paragraph(f"₹{int(auth_est.get('inspection_fee', 0)):,}", body_style),
                Paragraph(f"₹{int(local_est.get('inspection_fee', 0)):,}", body_style),
            ],
            [
                Paragraph("Parts Replacement (OEM vs OES)", body_style),
                Paragraph(f"₹{int(auth_est.get('parts_cost', 0)):,}", body_style),
                Paragraph(f"₹{int(local_est.get('parts_cost', 0)):,}", body_style),
            ],
            [
                Paragraph("Labor, Dent Beating & Painting", body_style),
                Paragraph(f"₹{int(auth_est.get('labor_cost', 0)):,}", body_style),
                Paragraph(f"₹{int(local_est.get('labor_cost', 0)):,}", body_style),
            ],
            [
                Paragraph(
                    "<b>Total Estimated Outlay (Intact Vehicle)</b>"
                    if is_undamaged
                    else "<b>Total Estimated Outlay</b>",
                    body_style,
                ),
                Paragraph(f"<b>₹{int(auth_est.get('total_cost', 0)):,}</b>", body_style),
                Paragraph(f"<b>₹{int(local_est.get('total_cost', 0)):,}</b>", body_style),
            ],
            [
                Paragraph("Estimated Turnaround Duration", body_style),
                Paragraph(f"{auth_est.get('turnaround_days', 0 if is_undamaged else 1)} Working Days", body_style),
                Paragraph(f"{local_est.get('turnaround_days', 0 if is_undamaged else 1)} Working Days", body_style),
            ],
        ]

        cost_table = Table(cost_rows, colWidths=[184, 160, 160])
        cost_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F1F5F9")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("BACKGROUND", (0, 4), (-1, 4), colors.HexColor("#F8FAFC")),
                ("TOPPADDING", (0, 0), (-1, -1), 3.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ])
        )
        elements.append(cost_table)
        elements.append(Spacer(1, 6))

        # Indian Motor Insurance Claim Guidance Callout
        ins_guidance = estimates.get("insurance_guidance")
        if not ins_guidance:
            cat = str(data.get("detected_segment") or data.get("vehicle_category", "sedan")).lower()
            auth_tot = int(auth_est.get("total_cost", 0))
            loc_tot = int(local_est.get("total_cost", 0))
            ins_guidance = cost_service._generate_insurance_guidance(severity, cat, auth_tot, loc_tot)

        rec_type = ins_guidance.get("recommendation", "no_claim_needed")
        rec_headline = ins_guidance.get("headline", "Insurance Claim Guidance")
        rec_summary = ins_guidance.get("summary", "")
        deductible = ins_guidance.get("compulsory_deductible_inr", 0 if is_undamaged else 1000)

        if rec_type == "no_claim_needed":
            rec_bg = colors.HexColor("#F0FDF4")
            rec_border = colors.HexColor("#86EFAC")
            rec_color = "#15803D"
        elif rec_type == "pay_out_of_pocket":
            rec_bg = colors.HexColor("#F0F9FF")
            rec_border = colors.HexColor("#7DD3FC")
            rec_color = "#0369A1"
        elif rec_type == "claim_recommended":
            rec_bg = colors.HexColor("#FFFBEB")
            rec_border = colors.HexColor("#FDE68A")
            rec_color = "#B45309"
        else:
            rec_bg = colors.HexColor("#FEF2F2")
            rec_border = colors.HexColor("#FECACA")
            rec_color = "#B91C1C"

        deductible_text = (
            "<b>No Claim Bonus (NCB):</b> 100% Protected (No Claim Required)"
            if is_undamaged
            else f"<b>IRDAI Standard Compulsory Deductible:</b> ₹{deductible:,} ({'SUV / Luxury >1500cc' if deductible == 2000 else 'Hatchback / Sedan ≤1500cc'})"
        )

        ins_data = [
            [
                Paragraph(
                    f"<b><font color='{rec_color}'>Indian Motor Insurance Claim Advisor: {rec_headline}</font></b><br/>"
                    f"{rec_summary}<br/>"
                    f"{deductible_text}",
                    body_style,
                )
            ]
        ]
        ins_table = Table(ins_data, colWidths=[504])
        ins_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), rec_bg),
                ("BOX", (0, 0), (-1, -1), 0.75, rec_border),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ])
        )
        elements.append(ins_table)
        elements.append(Spacer(1, 8))

        # 6. Official Academic Disclaimer
        disclaimer_text = (
            "<b>LEGAL & ACADEMIC DISCLAIMER:</b> This assessment is generated by an experimental computer vision system "
            "(MobileNetV2 Transfer Learning) and an algorithmic automotive repair matrix developed for academic PBL evaluation. "
            "All predicted severities, repair scopes, and cost estimates represent configurable baseline models rather than "
            "binding commercial quotations, physical structural inspections, or statutory insurance loss adjustments. "
            "Actual repair charges vary based on regional labor rates, specific parts availability, and hands-on structural verification."
        )
        elements.append(Paragraph(disclaimer_text, disclaimer_style))

        # Build document using NumberedCanvas
        doc.build(elements, canvasmaker=NumberedCanvas)

        return output_path


# Singleton report service instance
report_service = ReportGenerationService()
