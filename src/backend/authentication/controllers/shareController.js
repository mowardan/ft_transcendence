const {File, shared, User} = require('../models');

const isPositiveInteger = (value)=>{
    return Number.isInteger(value) && value > 0;
}
async function createShare(req, res, next)
{
    const fileId = Number(req.params.id);
    const ownerId = Number(req.user.id);
    const recipientUserId  = Number(req.body.recipient_user_id)
    const expiresAt = new Date(req.body.expires_at);
    if (!isPositiveInteger(fileId))
    {
        return res.status(400).json({ msg: 'Invalid file ID' });
    }
    if (!isPositiveInteger(ownerId))
    {
        return res.status(401).json({ msg: 'Invalid authenticated user' });
    }
    if (!isPositiveInteger(recipientUserId))
    {
        return res.status(400).json({ msg: 'Invalid recipient user ID' });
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
        if(recipientUserId === ownerId)
        {
            return res.status(400).json({msg : 'Cannot share a file with yourself'});
        }
        const recipient = await User.findOne({
            where:{
                id : recipientUserId
            },
            attributes: ['id']
        });
        if(!recipient)
        {
            return res.status(400).json({msg: 'recipient user not found'});
        }
        const newShare = await shared.create({
            file_id: file.id,
            recipient_user_id: recipient.id,
            permission: 'read',
            expires_at: expiresAt
        });
        return res.status(201).json({
            share:{
            id: newShare.id,
            file_id: newShare.file_id,
            recipient_user_id: newShare.recipient_user_id,
            permission: newShare.permission,
            created_at: newShare.created_at,
            expires_at: newShare.expires_at
            }
        })
    }
    catch(error){
        return next(error);
    }
}
module.exports = {createShare};