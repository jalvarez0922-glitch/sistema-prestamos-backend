const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Backend funcionando");
});

app.get("/prestamos", (req, res) => {
  const sql = "SELECT * FROM vw_reporte_prestamos";

  db.query(sql, (error, results) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(results);
  });
});

app.post("/prestamos", (req, res) => {
  const {
    id_solicitante,
    monto_solicitado
  } = req.body;

  const sql = `
    INSERT INTO prestamos
    (
      id_solicitante,
      monto_solicitado,
      monto_cubierto,
      tasa_interes,
      monto_total_pagar,
      estado
    )
    VALUES
    (?, ?, 0, 10, ?, 'PENDIENTE')
  `;

  const montoTotal = monto_solicitado * 1.10;

  db.query(
    sql,
    [
      id_solicitante,
      monto_solicitado,
      montoTotal
    ],
    (error, result) => {
      if (error) {
        return res.status(500).json(error);
      }

      res.json({
        mensaje: "Préstamo creado"
      });
    }
  );
});

app.get("/usuarios", (req, res) => {
  const sql = "SELECT id_usuario, nombre, apellido, tipo_usuario FROM usuarios";

  db.query(sql, (error, results) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(results);
  });
});

app.post("/cargar-saldo", (req, res) => {
  const { id_usuario, monto } = req.body;

  const sqlActualizar = `
    UPDATE billeteras
    SET saldo = saldo + ?
    WHERE id_usuario = ?
  `;

  db.query(sqlActualizar, [monto, id_usuario], (error) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const sqlMovimiento = `
      INSERT INTO movimientos_billetera
      (id_billetera, tipo_movimiento, concepto, monto)
      SELECT id_billetera, 'ENTRADA', 'Carga de saldo a billetera', ?
      FROM billeteras
      WHERE id_usuario = ?
    `;

    db.query(sqlMovimiento, [monto, id_usuario], (error2) => {
      if (error2) {
        return res.status(500).json({ error: error2.message });
      }

      res.json({ mensaje: "Saldo cargado correctamente" });
    });
  });
});

app.post("/solicitar-prestamo", (req, res) => {
  const { id_solicitante, monto_solicitado } = req.body;

  const sqlUsuario = "SELECT clasificacion FROM usuarios WHERE id_usuario = ?";

  db.query(sqlUsuario, [id_solicitante], (error, usuarios) => {
    if (error) return res.status(500).json({ error: error.message });

    const clasificacion = usuarios[0].clasificacion;

    let tasa = 10;
    if (clasificacion === "B") tasa = 15;
    if (clasificacion === "C") tasa = 20;

    const montoNumero = Number(monto_solicitado);
const monto_total = montoNumero + (montoNumero * tasa / 100);

    const sql = `
      INSERT INTO prestamos
      (id_solicitante, monto_solicitado, monto_cubierto, tasa_interes, monto_total_pagar, estado)
      VALUES (?, ?, 0, ?, ?, 'PENDIENTE')
    `;

    db.query(sql, [id_solicitante, montoNumero, tasa, monto_total], (error2) => {
      if (error2) return res.status(500).json({ error: error2.message });
      res.json({ mensaje: "Préstamo solicitado correctamente" });
    });
  });
});

app.post("/invertir", (req, res) => {
  const { id_prestamo, id_inversionista, monto_invertido } = req.body;

  const sql = `
    INSERT INTO inversiones (id_prestamo, id_inversionista, monto_invertido)
    VALUES (?, ?, ?)
  `;

  db.query(sql, [id_prestamo, id_inversionista, monto_invertido], (error) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json({ mensaje: "Inversión registrada correctamente" });
  });
});

app.post("/aprobar-prestamo/:id", (req, res) => {
  db.query("CALL aprobar_prestamo(?)", [req.params.id], (error) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json({ mensaje: "Préstamo aprobado correctamente" });
  });
});

app.get("/cuotas", (req, res) => {
  db.query("SELECT * FROM cuotas", (error, results) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(results);
  });
});

app.post("/pagar-cuota", (req, res) => {
  const { id_cuota, monto_pago } = req.body;

  db.query("CALL pagar_cuota(?, ?)", [id_cuota, monto_pago], (error) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json({ mensaje: "Cuota pagada correctamente" });
  });
});

app.get("/historial", (req, res) => {
  db.query("SELECT * FROM vw_historial_movimientos", (error, results) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(results);
  });
});

app.get("/reportes/prestamos", (req, res) => {
  db.query("SELECT * FROM vw_reporte_prestamos", (error, results) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(results);
  });
});

app.get("/reportes/inversiones", (req, res) => {
  db.query("SELECT * FROM vw_reporte_inversiones", (error, results) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(results);
  });
});

app.get("/cuotas/usuario/:id_usuario", (req, res) => {
  const { id_usuario } = req.params;

  const sql = `
    SELECT 
      c.id_cuota,
      c.id_prestamo,
      c.numero_cuota,
      c.monto_cuota,
      c.monto_pagado,
      c.estado,
      c.fecha_vencimiento
    FROM cuotas c
    JOIN prestamos p ON c.id_prestamo = p.id_prestamo
    WHERE p.id_solicitante = ?
      AND c.estado IN ('PENDIENTE', 'PARCIAL')
  `;

  db.query(sql, [id_usuario], (error, results) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(results);
  });
});

app.listen(3000, () => {
  console.log("Servidor backend corriendo en http://localhost:3000");
});