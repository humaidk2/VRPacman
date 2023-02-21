var Sequelize = require("sequelize");
var sequelize = new Sequelize({
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  dialect: process.env.DB_TYPE,
});

var bcrypt = require("bcrypt");

var Maps = require("./maps");

var User = sequelize.define(
  "User",
  {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
    },
    oAuthID: {
      type: Sequelize.STRING,
      defaultValue: null,
    },
    username: {
      type: Sequelize.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 20],
      },
    },
    email: {
      type: Sequelize.STRING,
      unique: true,
      defaultValue: null,
      validate: {
        isEmail: true,
        notEmpty: true,
        len: [1, 255],
      },
    },
    password: {
      type: Sequelize.STRING,
      defaultValue: null,
    },
    active: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
    },
    token: {
      type: Sequelize.TEXT,
      allowNull: true,
    },
    spHighScores_PC: {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    },
    spHighScores_VR: {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    },
    mpHighScores_PC: {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    },
    mpHighScores_VR: {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    },
  },
  {
    freezeTableName: true,
    classMethods: {
      generateHash: function (password) {
        return bcrypt.hashSync(password, bcrypt.genSaltSync(8), null);
      },
      validPassword: function (password, hash) {
        // return 'pacmanx';
        return bcrypt.compareSync(password, hash);
      },
    },
  }
);
User.generateHash = function (password) {
  return bcrypt.hashSync(password, bcrypt.genSaltSync(8), null);
};
User.validPassword = function (password, hash) {
  return bcrypt.compareSync(password, hash);
};
// force: true will drop the table if it already exists
User.sync({ force: true }).then(function () {
  return User.create({
    username: "admin",
    email: "testtest@gmail.com",
    password: "admin",
  });
});

module.exports = User;
