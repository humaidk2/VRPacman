var Sequelize = require("sequelize");
var syncAndSeed = require("./syncAndSeed");
var sequelize = new Sequelize({
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  dialect: process.env.DB_TYPE,
});

var ResetPassword = sequelize.define(
  "ResetPassword",
  {
    email: {
      type: Sequelize.STRING,
      allowNull: false,
    },
    token: {
      type: Sequelize.TEXT,
      allowNull: false,
    },
  },
  {
    freezeTableName: true,
  }
);

syncAndSeed(ResetPassword, "ResetPassword");

module.exports = ResetPassword;
