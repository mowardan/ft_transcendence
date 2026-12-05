'use strict';

const { TableName } = require('pg-promise');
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
			references: {
				model: 'User',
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
		TableName: 'Oauth_accounts',
    });

    return Oauth_account;
};