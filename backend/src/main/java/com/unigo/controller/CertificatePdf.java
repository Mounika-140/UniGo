package com.unigo.controller;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import com.unigo.model.Registration;
import java.awt.Color;
import java.io.ByteArrayOutputStream;

final class CertificatePdf {

  static final Color green = new Color(0x103D2B),
    gold = new Color(0xB59A5B);

  static void line(
    PdfContentByte c,
    String s,
    int size,
    int y,
    int style
  ) throws Exception {
    String face = style == 1 ? "Bold" : style == 2 ? "Italic" : "Regular";
    Font f = new Font(
      BaseFont.createFont(
        "fonts/LiberationSerif-" + face + ".ttf",
        BaseFont.IDENTITY_H,
        true
      ),
      size,
      0,
      green
    );
    float width = f.getCalculatedBaseFont(false).getWidthPoint(s, size);
    if (width > 720) f.setSize((size * 720) / width);
    ColumnText.showTextAligned(
      c,
      Element.ALIGN_CENTER,
      new Phrase(s, f),
      421,
      y,
      0
    );
  }

  static byte[] render(Registration r, String url, byte[] qr) throws Exception {
    var out = new ByteArrayOutputStream();
    var d = new Document(PageSize.A4.rotate());
    var writer = PdfWriter.getInstance(d, out);
    d.open();
    var c = writer.getDirectContent();
    c.setColorFill(new Color(0xF8F6EF));
    c.rectangle(0, 0, 842, 596);
    c.fill();
    c.setColorStroke(green);
    c.setLineWidth(4);
    c.rectangle(17, 17, 808, 561);
    c.stroke();
    c.setColorStroke(gold);
    c.setLineWidth(1);
    c.rectangle(25, 25, 792, 545);
    c.stroke();
    for (int x : new int[] { 43, 799 })
      for (int y : new int[] { 43, 552 }) {
        c.circle(x, y, 7);
        c.stroke();
      }
    var e = r.getEvent();
    line(c, "UniGo", 23, 515, 1);
    line(c, "Certificate of Participation", 42, 449, 0);
    line(c, "Presented to", 16, 400, 2);
    line(c, r.getStudent().getName(), 34, 353, 1);
    line(c, "for participating in", 16, 320, 2);
    line(c, e.getTitle(), 25, 281, 1);
    line(c, e.getOrganizer().getCollege(), 20, 249, 0);
    line(c, e.getEventDate() + "  to  " + e.getEndDate(), 14, 222, 0);
    line(
      c,
      "___________________                                        ___________________",
      17,
      149,
      0
    );
    line(
      c,
      "Event organizer                                                     College representative",
      14,
      126,
      2
    );
    Image img = Image.getInstance(qr);
    img.scaleAbsolute(116, 116);
    img.setAbsolutePosition(363, 95);
    c.addImage(img);
    line(
      c,
      "Issued " +
        r.getIssuedAt().toLocalDate() +
        "    /    " +
        r.getCertificateId(),
      12,
      77,
      0
    );
    line(c, url, 11, 53, 0);
    d.close();
    return out.toByteArray();
  }

  static byte[] ticket(Registration r, byte[] qr) throws Exception {
    var out = new ByteArrayOutputStream();
    var d = new Document(new Rectangle(842, 980));
    var writer = PdfWriter.getInstance(d, out);
    d.open();
    var c = writer.getDirectContent();
    c.setColorFill(new Color(0xF8F6EF));
    c.rectangle(0, 0, 842, 980);
    c.fill();
    c.setColorFill(green);
    c.rectangle(0, 858, 842, 122);
    c.fill();
    Font title = new Font(Font.TIMES_ROMAN, 36, 1, Color.WHITE);
    ColumnText.showTextAligned(
      c,
      Element.ALIGN_CENTER,
      new Phrase("UniGo    /    Event Pass", title),
      421,
      904,
      0
    );
    var e = r.getEvent();
    line(c, e.getCategory(), 20, 806, 2);
    line(c, e.getTitle(), 42, 742, 1);
    line(c, e.getOrganizer().getCollege(), 23, 697, 0);
    line(
      c,
      e.getEventDate() + "  to  " + e.getEndDate() + "   /   " + e.getVenue(),
      21,
      646,
      0
    );
    line(c, r.getStudent().getName(), 31, 584, 1);
    line(c, r.getStudent().getCollege(), 21, 545, 0);
    c.setColorStroke(gold);
    c.setLineDash(10, 6, 0);
    c.moveTo(0, 505);
    c.lineTo(842, 505);
    c.stroke();
    Image image = Image.getInstance(qr);
    image.setAbsolutePosition(261, 158);
    c.addImage(image);
    line(
      c,
      "Registration #" +
        r.getId() +
        "    /    " +
        (r.getCheckedIn() == null ? "Awaiting entry" : "Checked in"),
      21,
      109,
      1
    );
    line(c, "Pass ID   " + r.getPassId(), 19, 62, 0);
    d.close();
    return out.toByteArray();
  }
}
