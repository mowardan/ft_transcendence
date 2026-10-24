'use strict';

const { Model, DATE } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class User extends Model {}

    User.init({
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: false,
            allowNull: false,
            unique: true,
        },

        username: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: {
                isEmail: true,
            }
        },
        password: {
            type: DataTypes.STRING,
            allowNull: true,
            defaultValue: 'null',
        },
        picture_path: {
            type: DataTypes.STRING,
            allowNull: true,
            defaultValue: 'null',
        },
        
    }, {
        sequelize,
        modelName: 'User',
    });

    return User;
};