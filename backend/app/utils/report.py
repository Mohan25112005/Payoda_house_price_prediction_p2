import os
import logging
from datetime import datetime
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

try:
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib import colors
    reportlab_installed = True
except ImportError:
    reportlab_installed = False

def generate_pdf_report(
    prediction_id: int,
    input_features: dict,
    predicted_price: float,
    contributions: list,
    model_version: str,
    created_at: datetime
) -> str:
    """
    Generates a PDF report for a single prediction and returns the absolute path to the file.
    If ReportLab is not installed, falls back to a plain text report.
    """
    filename = f"prediction_report_{prediction_id}.pdf"
    dest_path = os.path.join(settings.REPORTS_DIR, filename)

    date_str = created_at.strftime("%Y-%m-%d %H:%M:%S")

    # 1. Generate via ReportLab if available
    if reportlab_installed:
        try:
            doc = SimpleDocTemplate(
                dest_path,
                pagesize=letter,
                rightMargin=54,
                leftMargin=54,
                topMargin=54,
                bottomMargin=54
            )
            story = []
            styles = getSampleStyleSheet()

            # Custom color palette (Glassmorphism inspired deep blues and teals)
            primary_color = colors.HexColor("#1A365D")   # Deep navy
            secondary_color = colors.HexColor("#0D9488") # Teal
            dark_neutral = colors.HexColor("#1F2937")    # Charcoal
            light_bg = colors.HexColor("#F3F4F6")        # Light grey
            accent_green = colors.HexColor("#10B981")    # Success Green

            # Custom Paragraph styles
            title_style = ParagraphStyle(
                'ReportTitle',
                parent=styles['Heading1'],
                fontSize=24,
                leading=28,
                textColor=primary_color,
                spaceAfter=6
            )
            subtitle_style = ParagraphStyle(
                'ReportSubtitle',
                parent=styles['Normal'],
                fontSize=10,
                textColor=colors.HexColor("#6B7280"),
                spaceAfter=20
            )
            h2_style = ParagraphStyle(
                'SectionHeader',
                parent=styles['Heading2'],
                fontSize=14,
                leading=18,
                textColor=secondary_color,
                spaceBefore=14,
                spaceAfter=8
            )
            body_style = ParagraphStyle(
                'Body',
                parent=styles['Normal'],
                fontSize=10,
                leading=14,
                textColor=dark_neutral
            )
            body_bold = ParagraphStyle(
                'BodyBold',
                parent=body_style,
                fontName='Helvetica-Bold'
            )
            price_style = ParagraphStyle(
                'PriceValue',
                parent=body_style,
                fontName='Helvetica-Bold',
                fontSize=18,
                textColor=accent_green
            )

            # Header Section
            story.append(Paragraph("House Price Prediction Report", title_style))
            story.append(Paragraph(f"Prediction ID: #{prediction_id}  |  Generated on: {date_str}  |  Model: {model_version}", subtitle_style))
            story.append(Spacer(1, 10))

            # Price Summary Card (Table with background block)
            summary_data = [
                [Paragraph("Estimated Selling Price", body_bold), Paragraph(f"${predicted_price:,.2f}", price_style)]
            ]
            summary_table = Table(summary_data, colWidths=[200, 300])
            summary_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), light_bg),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('TOPPADDING', (0, 0), (-1, -1), 12),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
                ('LEFTPADDING', (0, 0), (-1, -1), 15),
                ('RIGHTPADDING', (0, 0), (-1, -1), 15),
                ('LINEBELOW', (0, 0), (-1, -1), 2, secondary_color),
            ]))
            story.append(summary_table)
            story.append(Spacer(1, 15))

            # Explainable AI Contributions Section
            story.append(Paragraph("Top Feature Contributions (Local SHAP Impact)", h2_style))
            
            xai_data = [[Paragraph("Feature", body_bold), Paragraph("Value", body_bold), Paragraph("Price Impact ($)", body_bold)]]
            for item in contributions[:6]: # show top 6 contributions
                feature_name = item.get("feature", "Unknown")
                raw_val = item.get("raw_value", "N/A")
                impact = item.get("contribution", 0.0)
                
                sign = "+" if impact >= 0 else ""
                color = colors.HexColor("#10B981") if impact >= 0 else colors.HexColor("#EF4444")
                
                xai_data.append([
                    Paragraph(feature_name, body_style),
                    Paragraph(str(raw_val), body_style),
                    Paragraph(f"<font color='{color}'>{sign}${impact:,.2f}</font>", body_bold)
                ])
                
            xai_table = Table(xai_data, colWidths=[200, 150, 150])
            xai_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E5E7EB")),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#D1D5DB")),
            ]))
            story.append(xai_table)
            story.append(Spacer(1, 15))

            # Key House Specifications Section
            story.append(Paragraph("Key Property Specifications", h2_style))
            
            key_specs = [
                ("GrLivArea", "Above Grade Living Area (sqft)"),
                ("OverallQual", "Overall Quality Grade (1-10)"),
                ("YearBuilt", "Year Built"),
                ("TotalBsmtSF", "Total Basement Area (sqft)"),
                ("FullBath", "Full Bathrooms"),
                ("GarageCars", "Garage Car Capacity"),
                ("Neighborhood", "Neighborhood Area"),
                ("LotArea", "Lot Size (sqft)")
            ]
            
            specs_data = []
            temp_row = []
            for feat, label in key_specs:
                val = input_features.get(feat, "N/A")
                # Format numbers if numeric
                if isinstance(val, (int, float)) and feat not in ["YearBuilt", "OverallQual"]:
                    val = f"{val:,}"
                
                temp_row.extend([Paragraph(label, body_bold), Paragraph(str(val), body_style)])
                if len(temp_row) == 4:
                    specs_data.append(temp_row)
                    temp_row = []
            
            if temp_row:
                temp_row.extend([Paragraph("", body_style), Paragraph("", body_style)])
                specs_data.append(temp_row)

            specs_table = Table(specs_data, colWidths=[160, 90, 160, 90])
            specs_table.setStyle(TableStyle([
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                ('LINEBELOW', (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
            ]))
            story.append(specs_table)
            story.append(Spacer(1, 30))

            # Footer Note
            story.append(Paragraph("<font color='#9CA3AF'>Disclaimer: This evaluation is generated by a Machine Learning model trained on historical Ames housing sales records. It is intended for analytical purposes and does not represent a certified real estate appraisal.</font>", subtitle_style))

            doc.build(story)
            logger.info(f"PDF report generated at {dest_path}")
            return dest_path
        except Exception as e:
            logger.error(f"Failed to generate PDF via ReportLab: {e}. Falling back to plain text.")

    # 2. Heuristic fallback text report
    # If reportlab fails or is not installed, output a clean text representation
    try:
        dest_txt_path = dest_path.replace(".pdf", ".txt")
        with open(dest_txt_path, "w") as f:
            f.write("==================================================\n")
            f.write("             HOUSE PRICE PREDICTION REPORT        \n")
            f.write("==================================================\n")
            f.write(f"Prediction ID: #{prediction_id}\n")
            f.write(f"Generated on : {date_str}\n")
            f.write(f"Model Version: {model_version}\n\n")
            f.write("--------------------------------------------------\n")
            f.write(f"ESTIMATED SELLING PRICE: ${predicted_price:,.2f}\n")
            f.write("--------------------------------------------------\n\n")
            
            f.write("TOP FEATURE CONTRIBUTIONS (SHAP):\n")
            for item in contributions[:6]:
                f.write(f" - {item['feature']}: {item['raw_value']} (Impact: ${item['contribution']:,.2f})\n")
            f.write("\n")
            
            f.write("PROPERTY SPECIFICATIONS:\n")
            for k, v in input_features.items():
                # Only log key inputs to keep text neat
                if k in ["GrLivArea", "OverallQual", "YearBuilt", "TotalBsmtSF", "FullBath", "GarageCars", "Neighborhood"]:
                    f.write(f" - {k}: {v}\n")
            
            f.write("\n==================================================\n")
            f.write("Disclaimer: Machine Learning estimate. For analytical use.\n")
            f.write("==================================================\n")
            
        logger.info(f"Fallback Text report generated at {dest_txt_path}")
        return dest_txt_path
    except Exception as e:
        logger.error(f"Fallback text report generation failed: {e}")
        return ""
