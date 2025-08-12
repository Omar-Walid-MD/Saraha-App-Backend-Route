import nodeCron from "node-cron";
import * as DBService from "../../db/service/db.service.js";
import { TokenModel } from "../../db/models/Token.model.js";

async function deleteExpiredTokens()
{
    await DBService.deleteMany({
        model: TokenModel,
        filter: {
            expiresIn: {$lte: Date.now()}
        }
    });
    console.log("Executed job: Delete Expired Tokens");
}

export const startDeleteExpiredTokensJob = () => {
    console.log("Started job: Delete Expired Tokens");
    nodeCron.schedule("0 0 * * *",deleteExpiredTokens);
}
