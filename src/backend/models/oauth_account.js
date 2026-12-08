'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Oauth_account extends Model {}

    Oauth_account.init({
		id: {
			primaryKey: true,
			type: DataTypes.INTEGER,
			autoIncrement: true
		},
		user_id: {
			type: DataTypes.INTEGER,
			allowNull: true,
			unique: true,
			references: {
				model: 'Users',
				key: 'id'
			},
			onDelete: 'CASCADE'
		},
		provider: {
			type: DataTypes.STRING,
        	allowNull: false,
		},
		provider_user_id: {
			type: DataTypes.STRING,
			allowNull: false
		},
		granted_scopes: {
			type: DataTypes.ARRAY(DataTypes.STRING),
			allowNull: true,
			defaultValue: [],
		},
		createdAt: {
			allowNull: false,
			type: DataTypes.DATE,
		},
    }, {
        sequelize,
		timestamps: false,
        modelName: 'Oauth_account',
		tableName: 'Oauth_accounts',
    });

    return Oauth_account;
};
