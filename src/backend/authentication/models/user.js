'use strict';

const { Model, DATE } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class User extends Model {}

    User.init({
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
        },

        username: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        password: {
            type: DataTypes.STRING,
            allowNull: true,
            defaultValue: 'null',
        },
        picture_url: {
            type: DataTypes.STRING,
            allowNull: true,
            defaultValue: null,
        },
        email_verified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        totp_enabled: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        totp_secret_encrypted: {
            type: DataTypes.STRING,
            allowNull: true
        },
        email_notification: {
            allowNull: true,
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        mfa_challenge_jti: {
            allowNull: true,
            type: DataTypes.STRING,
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
        modelName: 'User',
    });

    return User;
};