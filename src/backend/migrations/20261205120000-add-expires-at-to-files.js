'use strict';

const { DataTypes } = require('sequelize');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up ({ context: queryInterface }) {
    await queryInterface.addColumn('Files', 'expires_at', {
      type: DataTypes.DATE,
      allowNull: true,
    });
  },

  async down ({ context: queryInterface }) {
    await queryInterface.removeColumn('Files', 'expires_at');
  },
};
