/* 반편성 — HWPX(한글 편집용) 생성기 (브라우저에서 JSZip 으로 .hwpx ZIP 패키지를 만듭니다)
   기존에 한글로 잘 열리던 장터 거래표/기악합주 편성표 HWPX 와 같은 골격(header.xml + section0.xml)을 씁니다.
   ※ 얼굴 사진은 한글 파일에 넣지 않습니다. 사진은 인쇄(PDF 저장) 화면에서 확인합니다. */
(function (global) {
  'use strict';

  var PAGE_W = 59528, PAGE_H = 84188, M_LR = 4252, M_TB = 4252;
  var CONTENT_W = PAGE_W - M_LR * 2;   // 51024 = 180mm
  var MM = 283.465;

  function hu(mm) { return Math.round(mm * MM); }
  function esc(t) {
    return String(t == null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var HEAD_NS = '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?><hh:head xmlns:ha="http://www.hancom.co.kr/hwpml/2011/app" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hp10="http://www.hancom.co.kr/hwpml/2016/paragraph" xmlns:hs="http://www.hancom.co.kr/hwpml/2011/section" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core" xmlns:hh="http://www.hancom.co.kr/hwpml/2011/head" xmlns:hhs="http://www.hancom.co.kr/hwpml/2011/history" xmlns:hm="http://www.hancom.co.kr/hwpml/2011/master-page" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf/" xmlns:epub="http://www.idpf.org/2007/ops" xmlns:ooxmlchart="http://www.hancom.co.kr/hwpml/2016/ooxmlchart" xmlns:hwpunitchar="http://www.hancom.co.kr/hwpml/2016/HwpUnitChar" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0" version="1.2" secCnt="1">';
  var HEAD_TAIL = '<hh:compatibleDocument targetProgram="HWP201X"><hh:layoutCompatibility/></hh:compatibleDocument><hh:docOption><hh:linkinfo path="" pageInherit="0" footnoteInherit="0"/></hh:docOption><hh:trackchageConfig flags="56"/></hh:head>';

  var FONTFACES = '<hh:fontfaces itemCnt="7">' +
    ['HANGUL', 'LATIN', 'HANJA', 'JAPANESE', 'OTHER', 'SYMBOL', 'USER'].map(function (lang) {
      return '<hh:fontface lang="' + lang + '" fontCnt="1"><hh:font id="0" face="함초롬바탕" type="TTF" isEmbedded="0"/></hh:fontface>';
    }).join('') + '</hh:fontfaces>';

  var SEC_NS = '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?><hs:sec xmlns:ha="http://www.hancom.co.kr/hwpml/2011/app" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hp10="http://www.hancom.co.kr/hwpml/2016/paragraph" xmlns:hs="http://www.hancom.co.kr/hwpml/2011/section" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core" xmlns:hh="http://www.hancom.co.kr/hwpml/2011/head" xmlns:hhs="http://www.hancom.co.kr/hwpml/2011/history" xmlns:hm="http://www.hancom.co.kr/hwpml/2011/master-page" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf/" xmlns:epub="http://www.idpf.org/2007/ops" xmlns:ooxmlchart="http://www.hancom.co.kr/hwpml/2016/ooxmlchart" xmlns:hwpunitchar="http://www.hancom.co.kr/hwpml/2016/HwpUnitChar" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0">';

  var VERSION_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?><hv:HCFVersion xmlns:hv="http://www.hancom.co.kr/hwpml/2011/version" tagetApplication="WORDPROCESSOR" major="5" minor="1" micro="0" buildNumber="1" os="1" xmlVersion="1.5" application="Hancom Office Hangul" appVersion="11, 0, 0, 3524 WIN32LEWindows_8"/>';
  var CONTAINER_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?><ocf:container xmlns:ocf="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf"><ocf:rootfiles><ocf:rootfile full-path="Contents/content.hpf" media-type="application/hwpml-package+xml"/><ocf:rootfile full-path="Preview/PrvText.txt" media-type="text/plain"/><ocf:rootfile full-path="META-INF/container.rdf" media-type="application/rdf+xml"/></ocf:rootfiles></ocf:container>';
  var MANIFEST_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?><odf:manifest xmlns:odf="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0"/>';
  var CONTAINER_RDF = '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about=""><ns0:hasPart xmlns:ns0="http://www.hancom.co.kr/hwpml/2016/meta/pkg#" rdf:resource="Contents/header.xml"/></rdf:Description><rdf:Description rdf:about="Contents/header.xml"><rdf:type rdf:resource="http://www.hancom.co.kr/hwpml/2016/meta/pkg#HeaderFile"/></rdf:Description><rdf:Description rdf:about=""><ns0:hasPart xmlns:ns0="http://www.hancom.co.kr/hwpml/2016/meta/pkg#" rdf:resource="Contents/section0.xml"/></rdf:Description><rdf:Description rdf:about="Contents/section0.xml"><rdf:type rdf:resource="http://www.hancom.co.kr/hwpml/2016/meta/pkg#SectionFile"/></rdf:Description><rdf:Description rdf:about=""><rdf:type rdf:resource="http://www.hancom.co.kr/hwpml/2016/meta/pkg#Document"/></rdf:Description></rdf:RDF>';
  var SETTINGS_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?><ha:HWPApplicationSetting xmlns:ha="http://www.hancom.co.kr/hwpml/2011/app" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0"><ha:CaretPosition listIDRef="0" paraIDRef="0" pos="16"/></ha:HWPApplicationSetting>';
  var PRV_IMAGE_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNkYAAAAAUAAW9oZ7wAAAAASUVORK5CYII=';

  function contentHpf(title) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><opf:package xmlns:ha="http://www.hancom.co.kr/hwpml/2011/app" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hp10="http://www.hancom.co.kr/hwpml/2016/paragraph" xmlns:hs="http://www.hancom.co.kr/hwpml/2011/section" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core" xmlns:hh="http://www.hancom.co.kr/hwpml/2011/head" xmlns:hhs="http://www.hancom.co.kr/hwpml/2011/history" xmlns:hm="http://www.hancom.co.kr/hwpml/2011/master-page" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf/" xmlns:ooxmlchart="http://www.hancom.co.kr/hwpml/2016/ooxmlchart" xmlns:hwpunitchar="http://www.hancom.co.kr/hwpml/2016/HwpUnitChar" xmlns:epub="http://www.idpf.org/2007/ops" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0" version="" unique-identifier="" id=""><opf:metadata><opf:title>' + esc(title) + '</opf:title><opf:language>ko</opf:language><opf:meta name="creator" content="text">rhwp</opf:meta><opf:meta name="CreatedDate" content="text"/><opf:meta name="ModifiedDate" content="text"/></opf:metadata><opf:manifest><opf:item id="header" href="Contents/header.xml" media-type="application/xml"/><opf:item id="section0" href="Contents/section0.xml" media-type="application/xml"/><opf:item id="settings" href="settings.xml" media-type="application/xml"/></opf:manifest><opf:spine><opf:itemref idref="header" linear="yes"/><opf:itemref idref="section0" linear="yes"/></opf:spine></opf:package>';
  }

  var SECPR = '<hp:secPr id="" textDirection="HORIZONTAL" spaceColumns="0" tabStop="8000" tabStopVal="4000" tabStopUnit="HWPUNIT" outlineShapeIDRef="0" memoShapeIDRef="0" textVerticalWidthHead="0" masterPageCnt="0"><hp:grid lineGrid="0" charGrid="0" wonggojiFormat="0"/><hp:startNum pageStartsOn="BOTH" page="0" pic="0" tbl="0" equation="0"/><hp:visibility hideFirstHeader="0" hideFirstFooter="0" hideFirstMasterPage="0" border="SHOW_ALL" fill="SHOW_ALL" hideFirstPageNum="0" hideFirstEmptyLine="0" showLineNumber="0"/><hp:lineNumberShape restartType="0" countBy="0" distance="0" startNumber="0"/><hp:pagePr landscape="PORTRAIT" width="' + PAGE_W + '" height="' + PAGE_H + '" gutterType="LEFT_ONLY"><hp:margin header="0" footer="0" gutter="0" left="' + M_LR + '" right="' + M_LR + '" top="' + M_TB + '" bottom="' + M_TB + '"/></hp:pagePr><hp:footNotePr><hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar=")" supscript="0"/><hp:noteLine length="0" type="NONE" width="0.1 mm" color="#000000"/><hp:noteSpacing betweenNotes="0" belowLine="0" aboveLine="0"/><hp:numbering type="CONTINUOUS" newNum="0"/><hp:placement place="EACH_COLUMN" beneathText="0"/></hp:footNotePr><hp:endNotePr><hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar=")" supscript="0"/><hp:noteLine length="0" type="NONE" width="0.1 mm" color="#000000"/><hp:noteSpacing betweenNotes="0" belowLine="0" aboveLine="0"/><hp:numbering type="CONTINUOUS" newNum="0"/><hp:placement place="END_OF_DOCUMENT" beneathText="0"/></hp:endNotePr><hp:pageBorderFill type="BOTH" borderFillIDRef="1" textBorder="PAPER" headerInside="0" footerInside="0" fillArea="PAPER"><hp:offset left="1417" right="1417" top="1417" bottom="1417"/></hp:pageBorderFill></hp:secPr>';

  /* ── 문서 1개분 빌더 ───────────────────────────────────────── */
  function Doc() {
    this.char = {}; this.charList = [];
    this.paraId = {}; this.paraList = [];
    this.bf = {}; this.bfList = [];
    this.pid = 1000;
    this._initStyles();
  }

  Doc.prototype.nid = function () { this.pid += 1; return this.pid; };

  Doc.prototype.addChar = function (key, height, bold, color) {
    this.char[key] = this.charList.length;
    this.charList.push({ height: height, bold: !!bold, color: color || '#000000' });
    return this.char[key];
  };
  Doc.prototype.addPara = function (key, align, ls, prev, next, left, right, indent) {
    this.paraId[key] = this.paraList.length;
    this.paraList.push({
      align: align || 'LEFT', ls: ls || 100, prev: prev || 0, next: next || 0,
      left: left || 0, right: right || 0, indent: indent || 0
    });
    return this.paraId[key];
  };
  Doc.prototype.addBf = function (l, r, t, b, fill) {
    var key = JSON.stringify([l || null, r || null, t || null, b || null, fill || 'none']);
    if (this.bf[key]) return this.bf[key];
    var id = this.bfList.length + 1;   // borderFill id 는 1부터
    this.bf[key] = id;
    this.bfList.push({ l: l || null, r: r || null, t: t || null, b: b || null, fill: fill || 'none' });
    return id;
  };

  Doc.prototype._initStyles = function () {
    var c = this.addChar.bind(this), p = this.addPara.bind(this);
    c('tiny', 100);
    c('title', 1800, true, '#1F3864');
    c('sub', 950, false, '#5A6270');
    c('th', 950, true, '#FFFFFF');
    c('grp', 1400, true, '#1F3864');
    c('grp2', 900, false, '#52627A');
    c('num', 950, true, '#2E75B6');
    c('name', 1100, true, '#111111');
    c('body', 850, false, '#333333');
    c('sex', 800, false, '#6B7280');
    c('cnt', 1000, true, '#1F3864');
    c('foot', 800, false, '#7A7A7A');

    p('l', 'LEFT', 100);
    p('c', 'CENTER', 100);
    p('r', 'RIGHT', 100);
    p('ti', 'CENTER', 100, 0, hu(3.0));
    p('su', 'CENTER', 100, 0, hu(4.0));
    p('hd', 'LEFT', 100, hu(4.5), hu(1.5));
    p('nl', 'LEFT', 120, hu(2.5), 0);
    p('ft', 'CENTER', 100, hu(3.5), 0);

    this.addBf(); // id 1: 테두리 없음
    this.OUTER = ['SOLID', '0.4 mm', '#1F3864'];
    this.INNER = ['SOLID', '0.1 mm', '#A9BBD6'];
    this.F_HEAD = '#1F3864';
    this.F_GRP = '#E8EEF7';
    this.F_ALT = '#F5F8FC';
    this.PADX = hu(1.0);
    this.PADY = hu(0.5);
  };

  Doc.prototype.charXml = function (i, ch) {
    var b = ch.bold ? '<hh:bold/>' : '';
    return '<hh:charPr id="' + i + '" height="' + ch.height + '" textColor="' + ch.color + '" shadeColor="none" useFontSpace="0" useKerning="0" symMark="NONE" borderFillIDRef="1">' +
      '<hh:fontRef hangul="1" latin="1" hanja="1" japanese="1" other="1" symbol="1" user="1"/>' +
      '<hh:ratio hangul="100" latin="100" hanja="100" japanese="100" other="100" symbol="100" user="100"/>' +
      '<hh:spacing hangul="0" latin="0" hanja="0" japanese="0" other="0" symbol="0" user="0"/>' +
      '<hh:relSz hangul="100" latin="100" hanja="100" japanese="100" other="100" symbol="100" user="100"/>' +
      '<hh:offset hangul="0" latin="0" hanja="0" japanese="0" other="0" symbol="0" user="0"/>' + b +
      '<hh:underline type="NONE" shape="SOLID" color="#000000"/><hh:strikeout shape="NONE" color="#000000"/>' +
      '<hh:outline type="NONE"/><hh:shadow type="NONE" color="#000000" offsetX="0" offsetY="0"/></hh:charPr>';
  };

  Doc.prototype.paraXml = function (i, p) {
    var margin = '<hh:margin><hc:intent value="' + p.indent + '" unit="HWPUNIT"/><hc:left value="' + p.left + '" unit="HWPUNIT"/><hc:right value="' + p.right + '" unit="HWPUNIT"/><hc:prev value="' + p.prev + '" unit="HWPUNIT"/><hc:next value="' + p.next + '" unit="HWPUNIT"/></hh:margin>';
    var ls = '<hh:lineSpacing type="PERCENT" value="' + p.ls + '" unit="HWPUNIT"/>';
    return '<hh:paraPr id="' + i + '" tabPrIDRef="0" condense="0" fontLineHeight="0" snapToGrid="0" suppressLineNumbers="0" checked="0">' +
      '<hh:align horizontal="' + p.align + '" vertical="BASELINE"/>' +
      '<hh:heading type="NONE" idRef="0" level="0"/>' +
      '<hh:breakSetting breakLatinWord="KEEP_WORD" breakNonLatinWord="KEEP_WORD" widowOrphan="0" keepWithNext="0" keepLines="0" pageBreakBefore="0" lineWrap="BREAK"/>' +
      '<hh:autoSpacing eAsianEng="0" eAsianNum="0"/>' +
      '<hp:switch><hp:case hp:required-namespace="http://www.hancom.co.kr/hwpml/2016/HwpUnitChar">' + margin + ls + '</hp:case><hp:default>' + margin + ls + '</hp:default></hp:switch>' +
      '<hh:border borderFillIDRef="1" offsetLeft="0" offsetRight="0" offsetTop="0" offsetBottom="0" connect="0" ignoreMargin="0"/></hh:paraPr>';
  };

  Doc.prototype.bfXml = function (id, b) {
    var NONE_EDGE = ['NONE', '0.1 mm', '#000000'];
    function edge(name, v) {
      var e = v || NONE_EDGE;
      return '<hh:' + name + 'Border type="' + e[0] + '" width="' + e[1] + '" color="' + e[2] + '"/>';
    }
    return '<hh:borderFill id="' + id + '" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">' +
      '<hh:slash type="NONE" Crooked="0" isCounter="0"/><hh:backSlash type="NONE" Crooked="0" isCounter="0"/>' +
      edge('left', b.l) + edge('right', b.r) + edge('top', b.t) + edge('bottom', b.b) +
      '<hc:fillBrush><hc:winBrush faceColor="' + b.fill + '" hatchColor="#999999" alpha="0"/></hc:fillBrush></hh:borderFill>';
  };

  Doc.prototype.buildHeader = function () {
    var self = this;
    return HEAD_NS + '<hh:beginNum page="1" footnote="1" endnote="1" pic="1" tbl="1" equation="1"/><hh:refList>' +
      FONTFACES +
      '<hh:borderFills itemCnt="' + this.bfList.length + '">' + this.bfList.map(function (b, i) { return self.bfXml(i + 1, b); }).join('') + '</hh:borderFills>' +
      '<hh:charProperties itemCnt="' + this.charList.length + '">' + this.charList.map(function (ch, i) { return self.charXml(i, ch); }).join('') + '</hh:charProperties>' +
      '<hh:tabProperties itemCnt="1"><hh:tabPr id="0" autoTabLeft="0" autoTabRight="0"/></hh:tabProperties>' +
      '<hh:paraProperties itemCnt="' + this.paraList.length + '">' + this.paraList.map(function (p, i) { return self.paraXml(i, p); }).join('') + '</hh:paraProperties>' +
      '<hh:styles itemCnt="1"><hh:style id="0" type="PARA" name="바탕글" engName="Normal" paraPrIDRef="0" charPrIDRef="0" nextStyleIDRef="0" langID="1042" lockForm="0"/></hh:styles>' +
      '</hh:refList>' + HEAD_TAIL;
  };

  Doc.prototype.run = function (charKey, text) {
    return '<hp:run charPrIDRef="' + this.char[charKey] + '"><hp:t>' + esc(text) + '</hp:t></hp:run>';
  };
  Doc.prototype.para = function (runs, paraKey, extraRun) {
    var cid = this.nid();
    if (typeof runs === 'string') runs = [['body', runs]];
    if (!runs || !runs.length) runs = [['tiny', '']];
    var inner = runs.map(function (r) { return this.run(r[0], r[1]); }, this).join('');
    return '<hp:p id="' + cid + '" paraPrIDRef="' + this.paraId[paraKey || 'l'] + '" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">' + (extraRun || '') + inner + '</hp:p>';
  };
  Doc.prototype.cell = function (parasXml, width, height, bfId, valign, margins) {
    var m = margins || [0, 0, 0, 0];
    return '<hp:tc name="" header="0" hasMargin="0" protect="0" editable="0" dirty="0" borderFillIDRef="' + bfId + '">' +
      '<hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="' + (valign || 'CENTER') + '" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">' +
      (parasXml && parasXml.length ? parasXml.join('') : this.para([])) + '</hp:subList>' +
      '<hp:cellAddr colAddr="0" rowAddr="0"/><hp:cellSpan colSpan="1" rowSpan="1"/>' +
      '<hp:cellSz width="' + width + '" height="' + height + '"/>' +
      '<hp:cellMargin left="' + m[0] + '" right="' + m[1] + '" top="' + m[2] + '" bottom="' + m[3] + '"/></hp:tc>';
  };
  /* rows: [[{span, xml, col, row}, ...], ...] */
  Doc.prototype.makeTable = function (rows, ncols, totalW, totalH) {
    var self = this;
    var trs = rows.map(function (row, ri) {
      var col = 0;
      var tcs = row.map(function (c) {
        var xml = c.xml
          .replace(/<hp:cellAddr colAddr="\d+" rowAddr="\d+"\/>/, '<hp:cellAddr colAddr="' + col + '" rowAddr="' + ri + '"/>')
          .replace(/<hp:cellSpan colSpan="\d+" rowSpan="\d+"\/>/, '<hp:cellSpan colSpan="' + (c.span || 1) + '" rowSpan="1"/>');
        col += (c.span || 1);
        return xml;
      });
      return '<hp:tr>' + tcs.join('') + '</hp:tr>';
    }).join('');
    return '<hp:tbl id="' + this.nid() + '" zOrder="0" numberingType="NONE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="1" rowCnt="' + rows.length + '" colCnt="' + ncols + '" cellSpacing="0" borderFillIDRef="1" noAdjust="0">' +
      '<hp:sz width="' + totalW + '" widthRelTo="ABSOLUTE" height="' + totalH + '" heightRelTo="ABSOLUTE" protect="0"/>' +
      '<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>' +
      '<hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:inMargin left="0" right="0" top="0" bottom="0"/>' + trs + '</hp:tbl>';
  };
  Doc.prototype.tablePara = function (tblXml) {
    return this.para([['tiny', '']], 'c', '<hp:run charPrIDRef="' + this.char.tiny + '">' + tblXml + '</hp:run>');
  };

  /* ── 데이터 → 문서 ────────────────────────────────────────── */
  function buildSection(data) {
    var d = new Doc();
    var out = [];

    // 1) 제목
    out.push(d.para([['title', data.title || '반편성표']], 'ti',
      '<hp:run charPrIDRef="' + d.char.tiny + '">' + SECPR + '</hp:run>'));
    // 2) 부제 (요약)
    if (data.subtitle) out.push(d.para([['sub', data.subtitle]], 'su'));
    if (data.condLine) out.push(d.para([['sub', data.condLine]], 'su'));

    var K = (data.classes || []).length;

    // 3) 반별 명렬표
    (data.classes || []).forEach(function (cls) {
      out.push(d.para([
        ['grp', cls.name + '  '],
        ['grp2', '남 ' + cls.male + ' · 여 ' + cls.female + ' · 계 ' + cls.count + '  ·  부담 ' + cls.burden]
      ], 'hd'));

      // 열 폭(mm): 번호 10 | 이름 24 | 성별 11 | 특성 63 | 올해 반·번호 24 | 비고 48  (합 180)
      var widthsMm = [10, 24, 11, 63, 24, 48];
      var colW = widthsMm.map(hu);
      colW[colW.length - 1] = CONTENT_W - colW.slice(0, -1).reduce(function (a, b) { return a + b; }, 0);
      var ncols = 6;
      var H_HEAD = hu(9), H_ROW = hu(8.2);
      var rows = [];
      var headers = ['번호', '이름', '성별', '특성', '올해 반·번호', '비고'];

      // 머리글
      rows.push(headers.map(function (h, ci) {
        var bf = d.addBf(ci === 0 ? d.OUTER : d.INNER, ci === ncols - 1 ? d.OUTER : d.INNER, d.OUTER, d.INNER, d.F_HEAD);
        return {
          span: 1,
          xml: d.cell([d.para([['th', h]], 'c')], colW[ci], H_HEAD, bf, 'CENTER', [d.PADX, d.PADX, 0, 0])
        };
      }));

      // 본문
      (cls.students || []).forEach(function (s, si) {
        var ri = si + 1;
        var fill = ri % 2 === 0 ? d.F_ALT : 'none';
        function bfAt(ci) {
          var l = ci === 0 ? d.OUTER : d.INNER;
          var r = ci === ncols - 1 ? d.OUTER : d.INNER;
          var b = ri === cls.students.length ? d.OUTER : d.INNER;
          return d.addBf(l, r, d.INNER, b, fill);
        }
        var cells = [
          { runs: [['num', String(s.num)]], para: 'c' },
          { runs: [['name', s.name]], para: 'c' },
          { runs: [['sex', s.gender || '-']], para: 'c' },
          { runs: [['body', s.traits || '']], para: 'l' },
          { runs: [['body', s.from || '']], para: 'c' },
          { runs: [['body', s.note || '']], para: 'l' }
        ];
        rows.push(cells.map(function (c, ci) {
          return {
            span: 1,
            xml: d.cell([d.para(c.runs, c.para)], colW[ci], H_ROW, bfAt(ci), 'CENTER',
              [d.PADX, d.PADX, d.PADY * 0.5, d.PADY * 0.5])
          };
        }));
      });

      var totalH = H_HEAD + H_ROW * Math.max(1, (cls.students || []).length);
      out.push(d.tablePara(d.makeTable(rows, ncols, CONTENT_W, totalH)));
      out.push(d.para([['tiny', '']], 'c'));
    });

    // 4) 균형 통계
    if (data.statsRows && data.statsRows.length) {
      out.push(d.para([['grp', '균형 통계']], 'hd'));
      var numericCols = K + 3; // 반별 + 최대/최소/편차
      var labelW = Math.max(hu(26), Math.min(hu(36), CONTENT_W - numericCols * hu(9)));
      var eachW = Math.floor((CONTENT_W - labelW) / numericCols);
      var statH = hu(8), statHead = hu(18);
      // 머리 2줄: [구분(2행)] [1반..K반] [최대] [최소] [편차]
      var headLabels = [];
      (data.classes || []).forEach(function (c) { headLabels.push(c.name); });
      headLabels.push('최대', '최소', '편차');
      var hrow = [{ span: 1, xml: d.cell([d.para([['th', '구분']], 'c')], labelW, statHead, d.addBf(d.OUTER, d.INNER, d.OUTER, d.INNER, d.F_HEAD), 'CENTER', [d.PADX, d.PADX, 0, 0]) }];
      headLabels.forEach(function (lb, i) {
        var right = i === headLabels.length - 1 ? d.OUTER : d.INNER;
        hrow.push({
          span: 1,
          xml: d.cell([d.para([['th', lb]], 'c')], eachW, statHead, d.addBf(d.INNER, right, d.OUTER, d.INNER, d.F_HEAD), 'CENTER', [0, 0, 0, 0])
        });
      });
      var rows2 = [hrow];
      data.statsRows.forEach(function (sr, si) {
        var ri = si + 1;
        var last = ri === data.statsRows.length;
        var fill = ri % 2 === 0 ? d.F_ALT : 'none';
        var row = [{
          span: 1,
          xml: d.cell([d.para([['body', sr.label]], 'l')], labelW, statH, d.addBf(d.OUTER, d.INNER, d.INNER, last ? d.OUTER : d.INNER, d.F_GRP), 'CENTER', [d.PADX, d.PADX, 0, 0])
        }];
        var vals = sr.values.concat([sr.max, sr.min, sr.diff]);
        vals.forEach(function (v, i) {
          var right = i === vals.length - 1 ? d.OUTER : d.INNER;
          row.push({
            span: 1,
            xml: d.cell([d.para([['body', String(v)]], 'c')], eachW, statH, d.addBf(d.INNER, right, d.INNER, last ? d.OUTER : d.INNER, fill), 'CENTER', [0, 0, 0, 0])
          });
        });
        rows2.push(row);
      });
      out.push(d.tablePara(d.makeTable(rows2, 1 + numericCols, CONTENT_W, statHead + statH * data.statsRows.length)));
      out.push(d.para([['tiny', '']], 'c'));
    }

    // 5) 분리·동반 조건 결과
    if (data.ruleRows && data.ruleRows.length) {
      out.push(d.para([['grp', '분리·동반 조건 확인']], 'hd'));
      var rw = [hu(22), hu(42), hu(42)];
      rw.push(CONTENT_W - rw[0] - rw[1] - rw[2]);
      var rH = hu(8.5), rHead = hu(9);
      var rrows = [];
      rrows.push(['구분', '학생 1', '학생 2', '결과'].map(function (h, ci) {
        var bf = d.addBf(ci === 0 ? d.OUTER : d.INNER, ci === 3 ? d.OUTER : d.INNER, d.OUTER, d.INNER, d.F_HEAD);
        return { span: 1, xml: d.cell([d.para([['th', h]], 'c')], rw[ci], rHead, bf, 'CENTER', [d.PADX, d.PADX, 0, 0]) };
      }));
      data.ruleRows.forEach(function (rr, ri0) {
        var ri = ri0 + 1, last = ri === data.ruleRows.length;
        var fill = ri % 2 === 0 ? d.F_ALT : 'none';
        var row = ['type', 'a', 'b', 'result'].map(function (k, ci) {
          var bf = d.addBf(ci === 0 ? d.OUTER : d.INNER, ci === 3 ? d.OUTER : d.INNER, d.INNER, last ? d.OUTER : d.INNER, fill);
          return { span: 1, xml: d.cell([d.para([['body', rr[k]]], ci === 3 ? 'l' : 'c')], rw[ci], rH, bf, 'CENTER', [d.PADX, d.PADX, 0, 0]) };
        });
        rrows.push(row);
      });
      out.push(d.tablePara(d.makeTable(rrows, 4, CONTENT_W, rHead + rH * data.ruleRows.length)));
      out.push(d.para([['tiny', '']], 'c'));
    }

    // 6) 안내문 · 꼬리말
    (data.notes || []).forEach(function (n, i) {
      out.push(d.para([['body', n]], 'nl'));
    });
    if (data.footer) out.push(d.para([['foot', data.footer]], 'ft'));

    return { sectionXml: SEC_NS + out.join('') + '</hs:sec>', headerXml: d.buildHeader() };
  }

  async function build(data) {
    if (!global.JSZip) throw new Error('JSZip 이 없어요');
    var sec = buildSection(data);
    var zip = new global.JSZip();
    function add(path, content, opts) {
      var o = Object.assign({ createFolders: false }, opts || {});
      zip.file(path, content, o);
    }
    add('mimetype', 'application/hwp+zip', { compression: 'STORE' });
    add('version.xml', VERSION_XML);
    add('META-INF/container.xml', CONTAINER_XML);
    add('META-INF/manifest.xml', MANIFEST_XML);
    add('META-INF/container.rdf', CONTAINER_RDF);
    add('Contents/content.hpf', contentHpf(data.title || '반편성표'));
    add('Contents/header.xml', sec.headerXml);
    add('Contents/section0.xml', sec.sectionXml);
    add('settings.xml', SETTINGS_XML);
    add('Preview/PrvText.txt', String(data.previewText || data.title || '반편성표'));
    add('Preview/PrvImage.png', PRV_IMAGE_B64, { base64: true });
    var blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/hwp+zip', compression: 'DEFLATE' });
    return blob;
  }

  global.ClassGroupHWPX = { build: build, _buildSection: buildSection };
})(window);
