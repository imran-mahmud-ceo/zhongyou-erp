const fs = require('fs');
const path = require('path');

const walkSync = (dir, filelist = []) => {
  fs.readdirSync(dir).forEach(file => {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      walkSync(filePath, filelist);
    } else if (filePath.endsWith('.jsx') || filePath.endsWith('.js')) {
      filelist.push(filePath);
    }
  });
  return filelist;
};

const files = walkSync('./src');
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;
  
  content = content.replace(/'\/api\/login'/g, "'/api/v1/auth/login'");
  content = content.replace(/'\/api\/admin\/users'/g, "'/api/v1/users'");
  content = content.replace(/'\/api\/admin\/create-user'/g, "'/api/v1/users'");
  content = content.replace(/'\/api\/user\/change-password'/g, "'/api/v1/auth/change-password'");
  content = content.replace(/'\/api\/lcs'/g, "'/api/v1/lc'");
  content = content.replace(/'\/api\/user\/profile'/g, "'/api/v1/auth/profile'");
  content = content.replace(/'\/api\/user\/me'/g, "'/api/v1/auth/me'");
  
  // generic replace for others
  content = content.replace(/'\/api\/(?!v1\/)/g, "'/api/v1/");
  
  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Updated', file);
  }
});
