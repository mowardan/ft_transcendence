'use strict';

const { timeStamp } = require('node:console');
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
	class File extends Model {
		/**
		 * * Helper method for defining associations.
		 * * This method is not a part of Sequelize lifecycle.
		 * * The `models/index` file will call this method automatically.
		 * 
		 * */
		static associate(models) {
			// define association here
		}
	}
	File.init({
		id: {
			primaryKey: true,
			autoIncrement: true,
			type: DataTypes.INTEGER,
		},
		owner_id: {
			allowNull: true,
			references: {
				model: 'Users',
				key: 'id'
			},
			type: DataTypes.INTEGER,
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
			type: DataTypes.DATE,
		},
		expires_at: {
			type: DataTypes.DATE,
			allowNull: true,
		},
	},
	{
		sequelize,
		timestamps: false,
		modelName: 'File',
		tableName: 'Files',
		indexes: [
			{
				name: "owner_id_and_filename_pair",
				unique: true,
				fields: ["owner_id", "filename"]
			}
		]
	});
	return File;
};
