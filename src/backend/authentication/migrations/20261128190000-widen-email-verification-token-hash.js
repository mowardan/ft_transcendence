'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up({ context: queryInterface }) {
    await queryInterface.changeColumn('Email_verification_tokens', 'token_hash', {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    });
  },

  async down({ context: queryInterface }) {
    await queryInterface.changeColumn('Email_verification_tokens', 'token_hash', {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    });
  },
};
