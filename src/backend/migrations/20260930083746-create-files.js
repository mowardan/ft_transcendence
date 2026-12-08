'use strict';

const { uniq } = require('lodash');
const { table } = require('node:console');
const { DataTypes, DATE } = require('sequelize');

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
			onDelete: 'CASCADE'
		},
		filename: {	
			allowNull: false,
			type: DataTypes.STRING,
		},
		mime_type: {
			type: DataTypes.STRING,
			allowNull: false
		},
		storage_path: {
			allowNull: false,
			type: DataTypes.STRING,
		},
		size_bytes: {
			allowNull: false,
			type: DataTypes.INTEGER,
		},
		createdAt: {
			allowNull: false,
			type: DataTypes.DATE
		},
    });
	await queryInterface.addIndex(
      "Files",
      ["owner_id", "filename"],
      {
        unique: true,
        name: "owner_id_and_filename_pair"
      }
    )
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
