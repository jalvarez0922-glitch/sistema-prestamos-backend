const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "127.0.0.1",
  user: "root",
  password: "1234",
  database: "sistema_prestamos",
  port: 3310
});

db.connect((error) => {
  if (error) {
    console.error("Error conectando a MariaDB:", error);
    return;
  }

  console.log("Conectado a MariaDB");
});

module.exports = db;