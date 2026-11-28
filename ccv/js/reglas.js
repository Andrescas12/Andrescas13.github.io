/* =====================================================================
 * MOTOR DE REGLAS (R2), LECTURA DE CSV Y VALIDACIÓN (R3)
 * Sin IA en tiempo de ejecución: todo sale de CCV.CATALOGO.
 * ===================================================================== */
(function (CCV) {
  'use strict';

  function sinTildes(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function clave(s) { return sinTildes(s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  CCV.sinTildes = sinTildes;

  /* ---------- Normalización de valores ---------- */
  function normalizar(campo, valor) {
    var v = valor == null ? '' : String(valor).trim();
    if (v === '') return '';
    var def = CCV.CAMPOS.find(function (c) { return c.c === campo; });
    if (!def) return v;
    if (def.t === 'sino') {
      var k = clave(v);
      if (['si', 's', 'yes', 'y', '1', 'true', 'verdadero', 'x'].indexOf(k) >= 0) return 'Sí';
      if (['no', 'n', '0', 'false', 'falso'].indexOf(k) >= 0) return 'No';
      return v;
    }
    if (def.t === 'opcion') {
      var kv = clave(v);
      if (campo === 'ROD') {
        if (kv.indexOf('afirm') === 0) return 'Afirmado';
        if (kv === 'ts' || kv.indexOf('tratamiento') >= 0 || kv.indexOf('(ts)') >= 0) return 'TS';
        if (kv.indexOf('flex') === 0) return 'Flexible';
        if (kv.indexOf('rigid') === 0) return 'Rígido';
      }
      for (var i = 0; i < def.o.length; i++) {
        if (clave(def.o[i]) === kv) return def.o[i];
      }
      if (campo === 'NT' && /^[123]$/.test(kv)) return 'NT' + kv;
      return v;
    }
    if (def.t === 'numero') {
      var n = v.replace(/\s/g, '');
      if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(n)) n = n.replace(/\./g, '').replace(',', '.');
      else n = n.replace(',', '.');
      return n;
    }
    if (def.t === 'lista') {
      return v.split(/[;,\/\s]+/).filter(Boolean).join(';');
    }
    return v;
  }
  CCV.normalizar = normalizar;

  /* ---------- Lectura de CSV (Anexo B.1) ---------- */
  CCV.leerCSV = function (texto) {
    texto = texto.replace(/^﻿/, '');
    var lineas = texto.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; });
    var datos = {}, desconocidos = [];
    var codigos = CCV.CAMPOS.map(function (c) { return c.c; });
    lineas.forEach(function (l, idx) {
      var sep = l.indexOf(';') >= 0 ? ';' : (l.indexOf('\t') >= 0 ? '\t' : ',');
      var p = l.split(sep);
      var cod = sinTildes(p[0]).replace(/"/g, '').trim().toUpperCase();
      var val = p.slice(1).join(sep === ',' && cod === 'DIAM' ? ';' : sep).replace(/^"|"$/g, '').trim();
      if (idx === 0 && cod === 'CAMPO') return;
      if (codigos.indexOf(cod) >= 0) datos[cod] = normalizar(cod, val);
      else if (cod) desconocidos.push(cod);
    });
    return { datos: datos, desconocidos: desconocidos };
  };

  CCV.aCSV = function (datos) {
    var out = ['campo;valor'];
    CCV.CAMPOS.forEach(function (c) { out.push(c.c + ';' + (datos[c.c] == null ? '' : datos[c.c])); });
    return out.join('\r\n');
  };

  /* ---------- Evaluación de condiciones con traza ---------- */
  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }

  function evalAtomo(a, d) {
    if (a.cualquiera) {
      var subs = a.cualquiera.map(function (s) { return evalAtomo(s, d); });
      var ok = subs.some(function (s) { return s.ok; });
      return {
        ok: ok,
        txtCond: '(' + subs.map(function (s) { return s.txtCond; }).join(' o ') + ')',
        txtOk: subs.filter(function (s) { return s.ok; }).map(function (s) { return s.txtOk; }).join(' o '),
        txtNo: subs.map(function (s) { return s.txtNo; }).join(' y ')
      };
    }
    var v = d[a.f];
    var vt = (v == null || v === '') ? '(vacío)' : v;
    if (a.en) {
      var ok2 = a.en.indexOf(v) >= 0;
      return {
        ok: ok2,
        txtCond: a.f + (a.en.length > 1 ? ' ∈ {' + a.en.join(', ') + '}' : ' = ' + a.en[0]),
        txtOk: a.etq ? (a.f === 'NT' ? a.etq : a.f + ' = ' + vt + ' (' + a.etq + ')') : a.f + ' = ' + vt,
        txtNo: a.f + ' = ' + vt + (a.etq ? ' (requiere ' + a.en.join(' / ') + ')' : '')
      };
    }
    var n = num(v);
    if (a.mayor != null) {
      return { ok: n != null && n > a.mayor, txtCond: a.f + ' > ' + a.mayor + ' m', txtOk: a.f + ' = ' + vt + ' m', txtNo: a.f + ' = ' + vt + (n != null ? ' m ≤ ' + a.mayor + ' m' : '') };
    }
    if (a.menorIgual != null) {
      return { ok: n != null && n <= a.menorIgual, txtCond: a.f + ' ≤ ' + a.menorIgual + ' m', txtOk: a.f + ' = ' + vt + ' m', txtNo: a.f + (n != null ? ' > ' + a.menorIgual + ' m' : ' = ' + vt) };
    }
    return { ok: false, txtCond: '?', txtOk: '', txtNo: '' };
  }

  CCV.textoCondicion = function (act) {
    return act.cuando.map(function (a) { return evalAtomo(a, {}).txtCond; }).join(' y ');
  };

  /* Evalúa todo el catálogo para un caso. Devuelve activadas y descartadas. */
  CCV.evaluar = function (d) {
    var activadas = [], descartadas = [], matriz = [];
    CCV.CATALOGO.forEach(function (act) {
      var trazas = act.cuando.map(function (a) { return evalAtomo(a, d); });
      var ok = trazas.every(function (t) { return t.ok; });
      matriz.push({ act: act, trazas: trazas, ok: ok });
      if (ok) {
        var regla = trazas.map(function (t) { return t.txtOk; }).join('; ');
        if (act.porCada) {
          var vals = String(d[act.porCada] || '').split(';').filter(Boolean);
          if (!vals.length) vals = ['___'];
          vals.forEach(function (val) {
            activadas.push(Object.assign({}, act, {
              d: act.d.replace('{' + act.porCada + '}', val),
              regla: regla + '; ' + act.porCada + ' = ' + val
            }));
          });
        } else {
          activadas.push(Object.assign({}, act, { regla: regla }));
        }
      } else {
        var razon = trazas.filter(function (t) { return !t.ok; }).map(function (t) { return t.txtNo; }).join('; ');
        descartadas.push(Object.assign({}, act, { razon: razon, d: act.d.replace('{DIAM}', '___') }));
      }
    });
    activadas.forEach(function (a, i) { a.n = i + 1; });
    var arts = [];
    activadas.forEach(function (a) { if (arts.indexOf(a.art) < 0) arts.push(a.art); });
    return { activadas: activadas, descartadas: descartadas, matriz: matriz, articulos: arts };
  };

  /* ---------- Validación de datos (R3) ---------- */
  CCV.validar = function (d) {
    var m = [];
    function err(c, t) { m.push({ nivel: 'error', campos: c, t: t }); }
    function adv(c, t) { m.push({ nivel: 'aviso', campos: c, t: t }); }
    var n = function (k) { return num(d[k]); };

    CCV.CAMPOS.forEach(function (c) {
      var v = d[c.c];
      var vacio = v == null || v === '';
      var dependiente = (c.c === 'ROCA' && d.CLASEXC !== 'Clasificada') || (c.c === 'CAPAS' && d.ROD !== 'Flexible') ||
        (c.c === 'DIAM' && d.ALC !== 'Sí') || (c.c === 'DT' && d.CORTE !== 'Sí' && d.PREST !== 'Sí') || (c.c === 'NT' && d.ROD === 'Afirmado');
      if (vacio) {
        if (!dependiente && !c.opcional) err([c.c], c.c + ' (' + c.n + ') está vacío.');
        return;
      }
      if (c.t === 'sino' && ['Sí', 'No'].indexOf(v) < 0) err([c.c], c.c + ' = "' + v + '" no es válido; use Sí o No.');
      if (c.t === 'opcion' && c.o.indexOf(v) < 0) err([c.c], c.c + ' = "' + v + '" no es un valor posible (' + c.o.join(' / ') + ').');
      if (c.t === 'numero' && (num(v) == null || num(v) < 0)) err([c.c], c.c + ' = "' + v + '" debe ser un número mayor o igual a cero.');
      if (c.t === 'lista' && !String(v).split(';').every(function (x) { return /^\d+(\.\d+)?$/.test(x) && parseFloat(x) > 0; }))
        err([c.c], 'DIAM = "' + v + '" debe ser una lista de diámetros en mm separados por ";" (p. ej. 900;1200).');
    });

    if (n('P02') === 0) adv(['P02'], 'La longitud del tramo es 0 km.');
    if (n('P03') != null && (n('P03') < 3 || n('P03') > 30)) adv(['P03'], 'Ancho de calzada poco usual (' + d.P03 + ' m). Verifique.');

    // Pavimento
    if (d.ROD === 'Afirmado' && d.DEM && d.DEM !== 'No') err(['ROD', 'DEM'], 'Incoherencia: ROD = Afirmado con DEM = ' + d.DEM + '. No se demarca sobre una superficie en afirmado.');
    if (d.ROD === 'Afirmado' && d.TACH === 'Sí') err(['ROD', 'TACH'], 'Incoherencia: ROD = Afirmado con tachas reflectivas (TACH = Sí).');
    if (d.ROD && d.ROD !== 'Flexible' && d.CAPAS) err(['CAPAS', 'ROD'], 'Incoherencia: CAPAS = ' + d.CAPAS + ' está definido pero ROD = ' + d.ROD + ' (solo aplica a Flexible). Se ignorará.');
    if (d.ROD === 'Flexible' && !d.CAPAS) err(['CAPAS'], 'ROD = Flexible exige definir CAPAS (1 o 2).');
    if (d.ROD && d.ROD !== 'Afirmado' && !d.NT) err(['NT'], 'Se requiere NT para asignar la clase de subbase y base.');
    if (d.ROD === 'Afirmado' && d.NT === 'NT3') adv(['ROD', 'NT'], 'Rodadura en afirmado con tránsito NT3: poco usual; verifique el diseño.');
    if (d.TACH === 'Sí' && d.DEM === 'No') adv(['TACH', 'DEM'], 'Tachas reflectivas sin demarcación de líneas: verifique.');

    // Explanación
    if (d.CLASEXC !== 'Clasificada' && d.ROCA === 'Sí') err(['ROCA', 'CLASEXC'], 'Incoherencia: ROCA = Sí solo aplica si CLASEXC = Clasificada. Con excavación sin clasificar la roca se paga dentro del 210.1.x. Se ignorará.');
    if (d.ROCA === 'Sí' && d.CORTE === 'No') adv(['ROCA', 'CORTE'], 'ROCA = Sí pero CORTE = No: la excavación en roca (210.2.1) es de la explanación, no se activará.');
    if ((d.CORTE === 'Sí' || d.PREST === 'Sí') && (d.DT == null || d.DT === '')) err(['DT'], 'Hay excavación (CORTE o PREST = Sí) pero falta la distancia de transporte DT.');
    if (d.CORTE === 'No' && d.PREST === 'No' && n('DT') > 0) adv(['DT'], 'DT = ' + d.DT + ' m pero no hay cortes ni préstamos: no hay material para transportar (900 no se activa).');
    if ((d.CORTE === 'Sí' || d.PREST === 'Sí') && n('DT') != null && n('DT') <= 100) adv(['DT'], 'DT = ' + d.DT + ' m ≤ 100 m: está dentro del acarreo libre; no se activa ningún ítem del Art. 900.');
    if (d.PREST === 'Sí' && d.TERR === 'No') adv(['PREST', 'TERR'], 'Se piden préstamos pero no hay terraplenes: verifique el destino del material de préstamo.');
    if (d.TERR === 'Sí' && d.CORTE === 'No' && d.PREST === 'No') adv(['TERR', 'CORTE', 'PREST'], 'Hay terraplenes sin cortes ni préstamos: ¿de dónde sale el material?');
    if (d.SUBR === 'Cemento' && d.SEP === 'Sí') adv(['SUBR', 'SEP'], 'Subrasante estabilizada con cemento y además geotextil de separación: combinación poco usual, verifique.');

    // Drenaje
    if (d.ALC === 'Sí' && !d.DIAM) err(['DIAM'], 'ALC = Sí exige al menos un diámetro en DIAM.');
    if (d.ALC === 'No' && d.DIAM) err(['DIAM', 'ALC'], 'Incoherencia: DIAM = ' + d.DIAM + ' definido pero ALC = No. Se ignorará.');
    if (d.ALC === 'Sí' && d.DIAM) String(d.DIAM).split(';').forEach(function (x) {
      var v = parseFloat(x); if (v && (v < 600 || v > 3000)) adv(['DIAM'], 'Diámetro ' + x + ' mm fuera del rango usual de alcantarillas (600 a 3000 mm).');
    });
    if (d.SUBD === 'Sí' && d.CUN === 'No') adv(['SUBD', 'CUN'], 'Subdrenes sin cunetas revestidas: verifique.');

    return m;
  };

  /* ---------- Justificación por capítulo (R6) ---------- */
  function lista(arr) {
    if (arr.length <= 1) return arr.join('');
    return arr.slice(0, -1).join(', ') + ' y ' + arr[arr.length - 1];
  }
  function items(arr) { return lista(arr.map(function (a) { return a.item + ' (' + a.u + ')'; })); }

  CCV.justificar = function (d, r) {
    var out = {};
    for (var cap = 2; cap <= 9; cap++) {
      var act = r.activadas.filter(function (a) { return a.cap === cap; });
      var des = r.descartadas.filter(function (a) { return a.cap === cap; });
      var p = [];
      var tiene = function (it) { return act.some(function (a) { return a.item === it; }); };
      if (cap === 2) {
        var c200 = act.filter(function (a) { return a.art === 200; });
        if (c200.length) p.push('El corredor tiene cobertura ' + (d.COB || '').toLowerCase() + ', por lo que se incluye' + (c200.length > 1 ? 'n los ítems ' : ' el ítem ') + lista(c200.map(function (a) { return a.item; })) + ' del Artículo 200, medido' + (c200.length > 1 ? 's' : '') + ' en hectáreas.');
        var c210 = act.filter(function (a) { return a.art === 210; });
        if (d.CORTE === 'Sí' || d.PREST === 'Sí') {
          p.push('Como ' + (d.CORTE === 'Sí' ? 'hay cortes' : 'no hay cortes') + (d.PREST === 'Sí' ? ' y se requieren préstamos' : '') + ' y la excavación se paga ' + (d.CLASEXC || '').toLowerCase() + (d.CLASEXC === 'Clasificada' ? (d.ROCA === 'Sí' ? ' (con presencia de roca)' : ' (sin roca)') : '') + ', se activa' + (c210.length > 1 ? 'n los ítems ' : ' el ítem ') + items(c210) + ' del Artículo 210.');
        } else p.push('No hay cortes ni préstamos, por lo que no se activa ningún ítem del Artículo 210.');
        if (tiene('220.1')) p.push('El proyecto contempla terraplenes (ítem 220.1, m³).');
        var sub = { Mejoramiento: 'mejoramiento con adición de materiales (ítem 230.1, m²)', Cemento: 'estabilización con cemento, que incluye el suministro del cemento (ítem 235.1, m³)', Geomalla: 'estabilización con geomalla (ítem 233.1, m²)' }[d.SUBR];
        if (sub) p.push('La subrasante requiere ' + sub + '.');
        else p.push('La subrasante no requiere tratamiento (SUBR = Ninguno).');
        if (tiene('231.1')) p.push('Se coloca geotextil de separación entre la subrasante y las capas granulares (ítem 231.1, m²).');
      } else if (cap === 3) {
        if (d.ROD === 'Afirmado') p.push('La rodadura es en afirmado, por lo que se activa el ítem 311.1 (m³) y no se usan subbase ni base granular.');
        else if (act.length) {
          var cl = { NT1: 'C', NT2: 'B', NT3: 'A' }[d.NT];
          p.push('Con rodadura ' + (d.ROD === 'TS' ? 'en tratamiento superficial' : d.ROD.toLowerCase()) + ' y tránsito ' + d.NT + ', la clase asignada a las capas granulares es ' + cl + ' (NT1 → C, NT2 → B, NT3 → A). Se activa' + (act.length > 1 ? 'n ' : ' ') + items(act) + '.');
          if (d.ROD === 'Rígido') p.push('En pavimento rígido la losa se apoya sobre la subbase, por lo que no se incluye base granular (Art. 330).');
        }
      } else if (cap === 4) {
        if (d.ROD === 'Flexible') {
          p.push('El pavimento es flexible con ' + d.CAPAS + ' capa' + (d.CAPAS === '2' ? 's' : '') + ' de mezcla asfáltica. Sobre la base se aplica riego de imprimación (420.1) y la rodadura es en MDC-19 (450.2).');
          if (d.CAPAS === '2') p.push('Al haber dos capas se incluye la capa intermedia en MDC-25 (450.1) y el riego de liga (421.1) entre ambas.');
          else p.push('Con una sola capa no se requieren capa intermedia MDC-25 (450.1) ni riego de liga (421.1).');
        } else if (d.ROD === 'TS') p.push('La rodadura es un tratamiento superficial simple (430.1) sobre base imprimada (420.1). No se usan mezclas en caliente.');
        else p.push('La rodadura es ' + (d.ROD || '').toLowerCase() + ', por lo que no aplican actividades de pavimentos asfálticos.');
      } else if (cap === 5) {
        if (d.ROD === 'Rígido') p.push('La rodadura es en pavimento de concreto hidráulico (ítem 500.1, m³), apoyado sobre subbase granular.');
        else p.push('La rodadura no es rígida, por lo que no aplica el Artículo 500.');
      } else if (cap === 6) {
        if (d.ALC === 'Sí') p.push('Hay alcantarillas de ' + lista(String(d.DIAM).split(';').map(function (x) { return x + ' mm'; })) + '. Como el pago de la tubería (661.1, un ítem por diámetro) no incluye excavación ni rellenos, se activan también 600.1.1, 610.1, 630.1 (cabezales y aletas) y 640.1 (acero de refuerzo).');
        else p.push('No hay alcantarillas, por lo que se descartan los Artículos 600, 610, 630, 640 y 661.');
        p.push(d.CUN === 'Sí' ? 'Se construyen cunetas revestidas en concreto (671.3, m³).' : 'No hay cunetas revestidas.');
        p.push(d.SUBD === 'Sí' ? 'Se incluyen subdrenes con geotextil (673.1) y material granular drenante (673.2).' : 'No se requieren subdrenes.');
      } else if (cap === 7) {
        if (d.DEM === 'Pintura') p.push('La demarcación de líneas es con pintura en frío (700.1, m).');
        else if (d.DEM === 'Termoplástica') p.push('La demarcación de líneas es con resina termoplástica (700.2, m).');
        else p.push('No se demarcan líneas.');
        if (d.TACH === 'Sí') p.push('Se instalan tachas reflectivas (701.1, u).');
        if (d.SEN === 'Sí') p.push('Se instala señalización vertical (710.1, u).');
        if (d.DEF === 'Sí') p.push('Se colocan defensas metálicas (730.1, m) con sus secciones finales (730.2, u).');
      } else if (cap === 8) {
        p.push(d.CERC === 'Sí' ? 'Se construyen cercas de alambre de púas con postes de concreto (800.2, m).' : 'No se requieren cercas (CERC = No).');
        p.push(d.PTAL === 'Sí' ? 'Los taludes se protegen con hidrosiembra controlada (810.3, m²).' : 'No se requiere protección vegetal de taludes.');
      } else if (cap === 9) {
        var dt = num(d.DT);
        if (d.CORTE !== 'Sí' && d.PREST !== 'Sí') p.push('No hay material excavado para transportar.');
        else if (dt == null) p.push('No se indicó la distancia de transporte.');
        else if (dt <= 100) p.push('La distancia de transporte (' + dt + ' m) está dentro del acarreo libre de 100 m, por lo que no se paga transporte.');
        else if (dt <= 1000) p.push('La distancia de transporte es de ' + dt + ' m, entre 100 m y 1000 m: se activa el ítem 900.1 (m³-E).');
        else p.push('La distancia de transporte es de ' + dt + ' m, mayor de 1000 m: se activa el ítem 900.2 (m³-km), medido a partir de los 100 m; se descarta el 900.1.');
      }
      if (des.length) {
        var uniq = [];
        des.forEach(function (x) { if (!uniq.some(function (u) { return u.item === x.item; })) uniq.push(x); });
        p.push('Actividades descartadas: ' + uniq.map(function (x) { return x.item + ' (' + x.razon + ')'; }).join('; ') + '.');
      }
      out[cap] = { activadas: act, descartadas: des, texto: p.join(' ') };
    }
    return out;
  };

  CCV.nombreArchivoArticulo = function (art) {
    var t = (CCV.ARTICULOS[art] || { t: 'Articulo' }).t;
    var limpio = sinTildes(t).replace(/[^A-Za-z0-9 ]+/g, ' ').trim().replace(/\s+/g, '_');
    return 'Art_' + art + '-22_' + limpio + '.pdf';
  };

  CCV.EJEMPLO_B = 'campo;valor\nP01;Vía nueva La Esperanza – El Mirador\nP02;4.20\nP03;7.30\nP04;Ondulado\nCOB;Mixta\nCORTE;Sí\nTERR;Sí\nPREST;No\nCLASEXC;Sin clasificar\nROCA;No\nDT;2500\nSUBR;Mejoramiento\nSEP;Sí\nROD;Flexible\nNT;NT2\nCAPAS;1\nALC;Sí\nDIAM;900\nCUN;Sí\nSUBD;Sí\nDEM;Pintura\nTACH;Sí\nSEN;Sí\nDEF;Sí\nPTAL;Sí\nCERC;No';
})(window.CCV);
