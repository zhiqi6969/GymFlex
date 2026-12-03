function requireLogin(req,res,next){if(!req.session.user){req.session.flash={kind:'warning',message:'Please log in to continue.'};return res.redirect('/login');}next();}
function requireAdmin(req,res,next){if(!req.session.user||req.session.user.role!=='admin')return res.status(403).render('error',{title:'Access denied',message:'Administrators only.'});next();}
module.exports={requireLogin,requireAdmin};
