'use strict';

const {
  Model, timeStamp
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
	class shared extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
	}
	shared.init({
		id: {
			primaryKey: true,
			allowNull: false,
			autoIncrement: true,
			type: DataTypes.INTEGER,
		},
		file_id: {
			references: {
				model: 'Files',
				key: 'id',
			},
			type: DataTypes.INTEGER,
			allowNull: true,
			onDelete: 'CASCADE'
		},
		recipient_user_id: {
			type: DataTypes.INTEGER,
			references: {
				model: 'Users',
				key: 'id',
			},
			allowNull: true,
			onDelete: 'CASCADE'
		},
		permission: {
			type: DataTypes.STRING,
			allowNull: false
		},
		createdAt: {
			allowNull: false,
			type: DataTypes.DATE,
		},
		expires_at: {
			allowNull: false,
			type: DataTypes.DATE
		},
	}, {
		sequelize,
		timestamps: false,
		modelName: 'shared',
		tableName: 'Shared',
	});
	return shared;
};
