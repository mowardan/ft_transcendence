'use strict';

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
			type: DataTypes.INTEGER,
		},
		owner_id: {
			allowNull: false,
			type: DataTypes.INTEGER,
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
		createdAt: {
			allowNull: false,
			type: DataTypes.DATE,
		}
	},
	{
		sequelize,
		modelName: 'File',
	});
	return File;
};
