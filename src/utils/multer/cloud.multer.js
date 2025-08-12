import multer from "multer";

export const fileValidation = {
    image: ["image/jpeg","image/png","image/gif"],
    document: ["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
};


export const cloudFileUpload = ({validation=[]}={}) => {

    const storage = multer.diskStorage({})

    function fileFilter(req,file,callback)
    {
        console.log(file);
        if(validation.includes(file.mimetype))
        {
            return callback(null,true);
        }
        return callback("Invalid file format",false);
    }

    return multer({fileFilter,storage});
}