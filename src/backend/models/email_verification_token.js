'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Email_verification_token extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    }
    Email_verification_token.init({ 
        id: {
            primaryKey: true,
            type: DataTypes.INTEGER,
            allowNull: true,
            autoIncrement: true,
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Users',
                key: 'id'
            },
            onDelete: 'CASCADE',
        },
        token_hash: {
            type: DataTypes.STRING(64),
            allowNull: false,
            unique: true,
        },
        expires_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        createdAt: {
            allowNull: false,
            type: DataTypes.DATE,
        },
    }, {
        sequelize,
        timestamps: false,
        modelName: 'Email_verification_token',
        tableName: 'Email_verification_tokens',
    });
    return Email_verification_token;
};
