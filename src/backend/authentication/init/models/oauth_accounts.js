'use strict';

const { TableName } = require('pg-promise');
const { Model, DATE } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class oauth_accounts extends Model {}

    oauth_accounts.init({
		id: {
			primaryKey: true,
			type: DataTypes.INTEGER,
			autoIncrement: true
		},
		user_id: {
			type: DataTypes.INTEGER,
			references: {
				model: 'Users',
				key: 'id'
			},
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
		updatedAt: {
			allowNull: false,
			type: DataTypes.DATE,
		},
    }, {
        sequelize,
        modelName: 'oauth_accounts',
		tableName: 'Oauth_accounts',
		indexes: [
			{
				name: "oauth_accounts_provider_user_id_unique",
				unique: true,
				fields: ["provider", "provider_user_id"]
			}
		]
    });

    return oauth_accounts;
};