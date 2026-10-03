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
			autoIncrement: true,
			allowNull: false,
			type: DataTypes.INTEGER,
		}
	}, {
		sequelize,
		modelName: 'shared',
	});
	return shared;
};