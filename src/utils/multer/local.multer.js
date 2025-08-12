import multer from "multer"
import path from "node:path";
import fs from "node:fs";

export const fileValidation = {
    image: ["image/jpeg","image/png","image/gif"],
    document: ["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
};

export const localFileUpload = ({customPath="general",validation=[]}={}) => {

    let basePath = `uploads/${customPath}`;

    const storage = multer.diskStorage({
        destination: function(req,file,callback)
        {
            if(req.user?._id)
            {
                basePath += `/${req.user._id}`;
            }

            const fullPath = path.resolve(`./src/${basePath}`);
            if(!fs.existsSync(fullPath))
            {
                fs.mkdirSync(fullPath,{recursive:true})
            }
            callback(null,fullPath)
        },
        filename: function(req,file,callback)
        {
            const uniqueFilename = Date.now()+"__"+Math.random()+"__"+file.originalname;
            
            file.finalPath = basePath+"/"+uniqueFilename;
            callback(null,uniqueFilename)
        }
    });

    const fileFilter = function(req,file,callback)
    {
        if(validation.includes(file.mimetype))
        {
            return callback(null,true);
        }
        return callback("Invalid file format",false);
    }

    return multer({
        dest:"./temp",
        fileFilter,
        storage
    })
}