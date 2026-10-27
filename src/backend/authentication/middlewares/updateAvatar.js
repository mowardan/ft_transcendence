const { jwtDecode } = require('jwt-decode');
const { User } = require('../models');

const updateAvatar = async (req, res) => {
    const { avatarUrl } = req.body;
    const { id } = req.user;
    const user = await User.findByPk(id);
    if (!user) {
        return res.status(404).json({
            msg: 'Not found'
        });
    }

    await User.update(
        {
            picture_url: avatarUrl
        },
        {
            where: { id: user.id }
        }
    );
    return res.status(200).json({
        msg: 'Avatar updated successfully!'
    });
}

module.exports = updateAvatar;