'use strict';

const { DataTypes } = require('sequelize');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up ({ context: queryInterface }) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await queryInterface.createTable('Files', {
		id: {
			primaryKey: true,
			autoIncrement: true,
			type: DataTypes.INTEGER,
		},
		owner_id: {
			type: DataTypes.INTEGER,
			references: {
				model: 'Users',
				key: 'id',
			},
		},
		filename: {
			allowNull: false,
			type: DataTypes.STRING,
		},
		storage: {
			allowNull: false,
			type: DataTypes.STRING,
		},
		size: {
			allowNull: false,
			type: DataTypes.INTEGER,
		},
		createdAT: {
			allowNull: false,
			type: DataTypes.DATE,
		},
    })
  },

  async down ({ context: queryInterface }) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
	await queryInterface.dropTable('Files');
  }
};
