
const {File , shared, User} = require("../models");
const {Op} = require('sequelize');

async function getSharedWithMe(req, res, next)
{
    try
    {
        const shares = await shared.findAll({
            where:{
                recipient_user_id: req.user.id,
                permission: 'read',
                expires_at:{
                    [Op.gt]: new Date()
                }
            },
            order: [['expires_at', 'DESC']]
        });
        const files = [];
        for (const share of shares)
        {
            const file = await File.findOne({
                where:{
                    id: share.file_id
                },
                 attributes: [
                    'id',
                    'filename',
                    'mime_type',
                    'size_bytes',
                    'created_at'
                 ]
            });
            if(file)
            {
                files.push({...file.toJSON(),
                        expires_at: share.expires_at,
                        permission: share.permission});
            }
        }
        return res.status(200).json({files});
    }
    catch(error)
    {
        return next(error);
    }
}


async function getSharedByMe(req, res, next)
{
    try
    {
        const files = await File.findAll({
            where:{
                owner_id: req.user.id
            },
            attributes: [
                'id',
                'filename',
                'mime_type',
                'size_bytes',
                'created_at'
            ]
        });
        const result= [];
        for (const file of files)
        {
            const shares = await shared.findAll({
                where:{
                file_id: file.id,
                permission: 'read',
                expires_at:{
                    [Op.gt]: new Date()
                }
            },
                order: [['expires_at', 'DESC']]
            });
            for(const share of shares)
            {
                const recipient = await User.findByPk(
                    share.recipient_user_id,
                    {
                        attributes: ['email']
                    }
                );
                result.push({
                    ...file.toJSON(),
                    recipient_email: recipient?.email || null,
                    permission: share.permission,
                    expires_at: share.expires_at
                })
            }
        }
        return res.status(200).json({files: result});
    }
    catch(error)
    {
        return next(error);
    }
}
module.exports = { getSharedByMe, getSharedWithMe };