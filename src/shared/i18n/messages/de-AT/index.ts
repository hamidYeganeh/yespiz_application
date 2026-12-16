import Application from "./Application.json";
import Language from "./Language.json";

import { menuMessages } from "@/shared/menu-messages";

const messages = {Application: menuMessages(Application, true), Language};
export default messages;
