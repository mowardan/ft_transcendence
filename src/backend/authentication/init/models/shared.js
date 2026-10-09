'use strict';
const {
  Model
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
	class shared extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
	static associate(models) {
      // define association here
	}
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
		},
		recipient_user_id: {
			type: DataTypes.INTEGER,
			references: {
				model: 'Users',
				key: 'id',
			},
			onDelete: 'SET NULL'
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
	}, {
		sequelize,
		modelName: 'shared',
	});
	return shared;
};