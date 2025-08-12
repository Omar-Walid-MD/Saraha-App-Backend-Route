export const findOne = async({model,filter={},select="",populate=[]}={}) => {
    return await model.findOne(filter).select(select).populate(populate);
}

export const findById = async({model,id,select="",populate=[]}={}) => {
    return await model.findById(id).select(select).populate(populate);
}

export const find = async({model,filter={},select="",populate=[]}={}) => {
    return await model.find(filter).select(select).populate(populate);
}

export const create = async({model,data={},options={validateBeforeSave:true}}={}) => {
    return await model.create(data,options);
}

export const updateOne = async({model,filter={},update={},options = {runValidators:true}}={}) => {
    return await model.updateOne(filter,update,options);
}

export const findOneAndUpdate = async({model,filter={},update={},select="",populate="",options = {runValidators:true,new:true}}={}) => {
    return await model.findOneAndUpdate(filter,{
        ...update,
        $inc: {__v:1}
    },options).select(select).populate(populate);
}

export const deleteOne = async({model,filter={}}={}) => {
    return await model.deleteOne(filter);
}

export const deleteMany = async({model,filter={}}={}) => {
    return await model.deleteMany(filter);
}