import Application from "./Application.json";
import Language from "./Language.json";

import { menuMessages } from "@/shared/menu-messages";

const messages = {Application: menuMessages(Application, false), Language};
export default messages;
