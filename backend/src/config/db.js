const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/login-system");

    console.log("MongoDB conectado");
  } catch (error) {
    console.log("Erro ao conectar MongoDB:", error);
  }
};

module.exports = connectDB;