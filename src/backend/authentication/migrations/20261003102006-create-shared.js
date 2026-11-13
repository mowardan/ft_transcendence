'use strict';

const { table } = require('node:console');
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
    await queryInterface.createTable('Shared', {
		id: {
			primaryKey: true,
			allowNull: false,
			autoIncrement: true,
			type: DataTypes.INTEGER,
		},
		file_id: {
			allowNull: true,
			references: {
				model: 'Files',
				key: 'id',
			},
			type: DataTypes.INTEGER,
		},
		recipient_user_id: {
			type: DataTypes.INTEGER,
			references: {
				model: 'Users',
				key: 'id',
			},
			allowNull: true,
		},
		permission: {
			type: DataTypes.STRING,
		},
		created_at: {
			allowNull: false,
			type: DataTypes.DATE,
		},
		expires_at: {
			allowNull: false,
			type: DataTypes.DATE
		},
    })
  },

  async down ({context: queryInterface }) {
	await queryInterface.dropTable('Shared');
  }
};
