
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
                    id: share.file_id,
                    [Op.or]: [
                        { expires_at: null },
                        { expires_at: { [Op.gt]: new Date() } }
                    ]
                },
                 attributes: [
                    'id',
                    'filename',
                    'mime_type',
                    'size_bytes',
                    'createdAt'
                 ]
            });
            if (file)
            {
                files.push({
                        share_id: share.id,
                        ...file.toJSON(),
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
                owner_id: req.user.id,
                [Op.or]: [
                    { expires_at: null },
                    { expires_at: { [Op.gt]: new Date() } }
                ]
            },
            attributes: [
                'id',
                'filename',
                'mime_type',
                'size_bytes',
                'createdAt'
            ]
        });
        const result = [];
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
                    share_id: share.id,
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

async function deleteShare(req, res , next)
{
    try{
        const shareId = Number(req.params.shareId ?? req.params.shared ?? req.params.id);        const userId = Number(req.user.id);
        if(!Number.isInteger(shareId) || shareId <= 0)
        {
            return res.status(400).json({
                msg : 'invalid share ID'
            });
        }
        const share = await shared.findByPk(shareId);
        if(!share)
        {
            return res.status(404).json({
                msg: 'share not found'
            });
        }
        const file = await File.findOne({
            where:{
                id: share.file_id
            },
            attributes: ['id','owner_id']
        });
        const isOwner = file && Number(file.owner_id) === userId;
        const isRecipient = Number(share.recipient_user_id) === userId;
        if(!isOwner && !isRecipient)
        {
            return res.status(403).json({
                msg:'you are not allowed to remove this share'
            });
        }
        await share.destroy();
        return res.sendStatus(204);
    }
    catch(error)
    {
        console.error(error);
        return next(error);
    }
}
module.exports = { getSharedByMe, getSharedWithMe, deleteShare };