'use strict';

const { DataTypes } = require('sequelize');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up({ context: queryInterface }) {
        await queryInterface.createTable("Users", {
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
            },
            picture_url: {
                type: DataTypes.STRING,
                allowNull: true,
                defaultValue: null
            },
            email_verified: {
                type: DataTypes.BOOLEAN,
                defaultValue: false,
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
        });
        await queryInterface.addColumn('Users', 'totp_enabled', {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        });
        await queryInterface.addColumn('Users', 'totp_secret_encrypted', {
            type: DataTypes.STRING,
            allowNull: true
        });
        await queryInterface.addColumn('Users', 'email_notification', {
            defaultValue: false,
            type: DataTypes.BOOLEAN,
        })
    },

    async down({ context: queryInterface }) {
        await queryInterface.removeColumn('Users', 'totp_enabled'); 
        await queryInterface.removeColumn('Users', 'totp_secret_encrypted'); 
        await queryInterface.removeColumn('Users', 'email_notification'); 
        await queryInterface.dropTable("Users");
    }
};