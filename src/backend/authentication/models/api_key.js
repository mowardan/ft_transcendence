'use strict';

const { timeStamp } = require('node:console');
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Api_key extends Model {
    static associate(models) {
      Api_key.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user',
      });
    }
  }

  Api_key.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id',
      },
      onDelete: 'CASCADE'
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    key_hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    last_used_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    revoked_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
    },
  }, {
    sequelize,
    timestamps: false,
    modelName: 'Api_key',
    tableName: 'Api_keys',
    indexes: [
      {
        name: 'api_keys_user_id_idx',
        fields: ['user_id'],
      },
    ],
  });

  return Api_key;
};
