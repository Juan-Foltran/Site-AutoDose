import app from "./app.js";
import pool from "./src/db/conn.js";

const port = process.env.PORT || 3333;

const starterServer = async () => {
  try {
    await pool.connect();

    console.log("DataBase is working");

    return app.listen(port, () => {
      console.log("server is runing");
    });
  } catch (err) {
    console.error("Erro ao conectar ao banco", err);
    process.exit(1);
  }
};

starterServer();
