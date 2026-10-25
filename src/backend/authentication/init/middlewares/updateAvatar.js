const { jwtDecode } = require('jwt-decode');
const { User } = require('../models');

const updateAvatar = async (req, res) => {
    const { avatarUrl } = req.body;
    const token = req.headers.cookie;
    console.log(req.headers.cookie);
    console.log(token);
    if (!token) {
        return res.status(400).json({
            msg: 'Bad Request!'
        });
    }

    const decoded = jwtDecode(token);
    if (!decoded || !decoded.id) {
        res.status(401).json({
            msg: 'Unauthorized action'
        });
    }
    const user = await User.findByPk(decoded.id);
    if (!user) {
        return res.status(404).json({
            msg: 'Not found'
        });
    }

    await User.update(
        {
            picture_path: avatarUrl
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