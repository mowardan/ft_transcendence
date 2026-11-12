const {File, shared, User} = require('../models');

const isPositiveInteger = (value)=>{
    return Number.isInteger(value) && value > 0;
}
async function createShare(req, res, next)
{
    const fileId = Number(req.params.id);
    const ownerId = Number(req.user.id);
    const recipientUserEmail  = req.body.recipient_email;
    const expiresAt = new Date(req.body.expires_at);
    if (!isPositiveInteger(fileId))
    {
        return res.status(400).json({ msg: 'Invalid file ID' });
    }
    if (!isPositiveInteger(ownerId))
    {
        return res.status(401).json({ msg: 'Invalid authenticated user' });
    }
    if(!req.body.expires_at || Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date())
    {
        return res.status(400).json({msg : 'Expiration date must be a valid future date'});
    }

    try
    {
        const file = await File.findOne({
            where:{
                id: fileId,
                owner_id: ownerId
            }
        });
        if(!file)
        {
            return res.status(400).json({msg : 'file not found'});
        }
        const recipient = await User.findOne({
            where:{
                email: recipientUserEmail
            },
            attributes: ['id', 'email']
        });
        if(!recipient)
        {
            return res.status(400).json({msg: 'recipient user not found'});
        }
        if(recipient.id === ownerId)
        {
            return res.status(400).json({msg : 'Cannot share a file with yourself'});
        }
        const existingShare = await shared.findOne({
            where: {
                file_id: file.id,
                recipient_user_id: recipient.id
            },
            order: [['expires_at', 'DESC'], ['id', 'DESC']]
        });
        const share = existingShare
            ? await existingShare.update({
                permission: 'read',
                expires_at: expiresAt
            })
            : await shared.create({
                file_id: file.id,
                recipient_user_id: recipient.id,
                permission: 'read',
                created_at: new Date(),
                expires_at: expiresAt
            });
        return res.status(existingShare ? 200 : 201).json({
            share:{
            id: share.id,
            file_id: share.file_id,
            recipient_user_id: share.recipient_user_id,
            permission: share.permission,
            created_at: share.created_at,
            expires_at: share.expires_at
            }
        })
    }
    catch(error){
        return next(error);
    }
}
module.exports = {createShare};