import csv
import io
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

def generate_csv_report(detections, video_info):
    """Generate CSV report of detections"""
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow(['WatchTower - Face Detection Report'])
    writer.writerow(['Generated:', datetime.now().strftime('%Y-%m-%d %H:%M:%S')])
    writer.writerow(['Video:', video_info.get('filename', 'Unknown')])
    writer.writerow(['Total Detections:', len(detections)])
    writer.writerow([])
    
    # Column headers
    writer.writerow(['#', 'Timestamp', 'Date', 'Time', 'Confidence %', 'Frame Number'])
    
    # Data rows
    for idx, detection in enumerate(detections, 1):
        writer.writerow([
            idx,
            f"{detection['timestamp_seconds']:.2f}s",
            detection.get('date_detected', 'N/A'),
            detection.get('time_detected', 'N/A'),
            f"{detection['confidence'] * 100:.2f}",
            detection['frame_number']
        ])
    
    return output.getvalue()

def generate_pdf_report(detections, video_info, storage_base_path):
    """Generate PDF report of detections"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    elements = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#2563eb'),
        spaceAfter=30,
    )
    
    # Title
    elements.append(Paragraph("WatchTower Detection Report", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Report info
    info_data = [
        ['Generated:', datetime.now().strftime('%Y-%m-%d %H:%M:%S')],
        ['Video:', video_info.get('filename', 'Unknown')],
        ['Total Detections:', str(len(detections))],
    ]
    
    info_table = Table(info_data, colWidths=[2*inch, 4*inch])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Detections table
    table_data = [['#', 'Timestamp', 'Date', 'Time', 'Confidence', 'Frame']]
    
    for idx, detection in enumerate(detections, 1):
        table_data.append([
            str(idx),
            f"{detection['timestamp_seconds']:.2f}s",
            detection.get('date_detected', 'N/A'),
            detection.get('time_detected', 'N/A'),
            f"{detection['confidence'] * 100:.1f}%",
            str(detection['frame_number'])
        ])
    
    detections_table = Table(table_data, colWidths=[0.5*inch, 1*inch, 1.2*inch, 1.2*inch, 1*inch, 0.8*inch])
    detections_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2563eb')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 11),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f9fafb')]),
    ]))
    elements.append(detections_table)
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()

