function generateDocx(data, headerTitle) {
  const { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, WidthType, HeightRule, BorderStyle, PageOrientation, VerticalAlign, AlignmentType, Header } = docx;

  // Measurements (1 inch = 1440 twips)
  const CELL_WIDTH = 5 * 1440; 
  const CELL_HEIGHT = 1.5 * 1440;

  function buildCell(h) {
    if (!h) return new TableCell({
      width: { size: CELL_WIDTH, type: WidthType.DXA },
      verticalAlign: VerticalAlign.CENTER,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        right: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
      },
      margins: { left: 240, right: 100 },
      children: [new Paragraph("")]
    });


    // Clean the address by removing any occurrence of the state or pincode
    const statePincodeText = (h.statePincode || "").trim();
    const rawAddress = (h.address || "").trim();
    let cleanedAddress = rawAddress;

    if (statePincodeText) {
      const stateLower = statePincodeText.split('-')[0]?.trim();
      const pinMatch = statePincodeText.match(/\d{5,6}/);
      const pinText = pinMatch ? pinMatch[0] : null;

      if (pinText) {
        const pinRegex = new RegExp(pinText.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&"), 'g');
        cleanedAddress = cleanedAddress.replace(pinRegex, '');
      }
      if (stateLower) {
        const stateRegex = new RegExp(stateLower.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&"), 'ig');
        cleanedAddress = cleanedAddress.replace(stateRegex, '');
      }
      // remove stray separators and trim
      cleanedAddress = cleanedAddress.replace(/[,-]+\s*$/,'').replace(/\s{2,}/g,' ').trim();
    }

    const children = [];

    if (h.name) children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      children: [new TextRun({ text: h.name, bold: true, size: 32, font: "Calibri" })],
      spacing: { after: 40 }
    }));

    if (cleanedAddress) children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      children: [new TextRun({ text: cleanedAddress, size: 28, font: "Calibri" })]
    }));

    if (h.city) children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      children: [new TextRun({ text: h.city, size: 28, font: "Calibri" })]
    }));

    // Always place statePincode on the next line (separate paragraph) if present
    if (statePincodeText) children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      children: [new TextRun({ text: statePincodeText, size: 28, font: "Calibri" })]
    }));

    if (h.phone) children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      children: [new TextRun({ text: h.phone, size: 28, font: "Calibri" })]
    }));

    return new TableCell({
      width: { size: CELL_WIDTH, type: WidthType.DXA },
      verticalAlign: VerticalAlign.CENTER,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        right: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
      },
      margins: { left: 240, right: 100 },
      children: children.length ? children : [new Paragraph("")]
    });
  }

  const sections = [];
  // Strictly process 8 hospitals per page (2 columns x 4 rows)
  for (let i = 0; i < data.length; i += 8) {
    const pageData = data.slice(i, i + 8);
    const tableRows = [];

    for (let r = 0; r < 4; r++) {
      const idx1 = r * 2;
      const idx2 = r * 2 + 1;
      
      tableRows.push(new TableRow({
        height: { value: CELL_HEIGHT, rule: HeightRule.EXACT },
        children: [
          buildCell(pageData[idx1]),
          buildCell(pageData[idx2])
        ]
      }));
    }

    sections.push({
      properties: {
        page: { size: { orientation: PageOrientation.LANDSCAPE } },
        margin: { top: 720, bottom: 400, left: 720, right: 720 } 
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              children: [new TextRun({ text: headerTitle || "SEARCH RESULTS", bold: true, size: 36, font: "Calibri" })],
              alignment: AlignmentType.CENTER
            })
          ]
        })
      },
      children: [
        new Table({
          rows: tableRows,
          width: { size: CELL_WIDTH * 2, type: WidthType.DXA }
        })
      ]
    });
  }

  const doc = new Document({ sections });

  // Sanitize title for use as a filename — keep spaces and commas, remove invalid characters and control chars, collapse multiple spaces, trim trailing dots/spaces
  const rawTitle = (headerTitle || 'Export').toString();
  let safeTitle = rawTitle.replace(/[\/\:\*\?"<>\|\r\n]/g, '').replace(/\s+/g, ' ').replace(/[ .]+$/,'').trim() || 'Export';
  const fileName = `${safeTitle}_Hospitals.docx`;

  Packer.toBlob(doc).then(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  });
}