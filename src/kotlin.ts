import {
  Generator,
  GetMethodTypings,
  GetMethodAliasName,
  GetParamsTyping,
} from "./generator-interface";

import { ContentDescriptorObject, MethodObject, OpenrpcDocument as OpenRPC } from "@open-rpc/meta-schema";
import { languageSafeName, getTitle } from "@json-schema-tools/transpiler/build/utils";
import titleizer from "@json-schema-tools/titleizer";

export const getMethodAliasName: GetMethodAliasName = (method) => {
  if (!method.name) {
    return "UnnamedMethod";
  }
  return languageSafeName(method.name);
};

const getParamsTyping = (method: MethodObject, joinString?: string): string => {
  const params = (method.params as ContentDescriptorObject[]).map(
    (param) => {
      try {
        // Handle the case where schema might still have refs
        let schema = param.schema;
        if (schema && typeof schema === 'object' && '$ref' in schema && schema.$ref) {
          // If we encounter a $ref that wasn't dereferenced, fall back to a generic type name
          const refName = schema.$ref.split('/').pop() || 'Any';
          const kotlinType = languageSafeName(refName);
          const nullability = param.required === false ? "?" : "";
          const defaultValue = param.required === false ? " = null" : "";
          return `${param.name}: ${kotlinType}${nullability}${defaultValue}`;
        }
        
        let kotlinType: string;
        try {
          kotlinType = languageSafeName(getTitle(titleizer(schema)));
        } catch (titleizerError) {
          // If titleizer fails, fall back to a safe type name
          console.warn(`Titleizer failed for param ${param.name}, using fallback type: JsonElement`);
          kotlinType = 'JsonElement';
        }
        const nullability = param.required === false ? "?" : "";
        const defaultValue = param.required === false ? " = null" : "";
        return `${param.name}: ${kotlinType}${nullability}${defaultValue}`;
      } catch (error) {
        console.error("Error processing param schema:", param.name, JSON.stringify(param.schema, null, 2));
        throw error;
      }
    }
  ).join(joinString || ", ");

  return params;
};

const getMethodTyping = (method: MethodObject): string => {
  const result = method.result as ContentDescriptorObject;
  const mutableSchema = (result.schema === true || result.schema === false) ? result.schema : { ...result.schema };
  
  let resultTypeName: string;
  try {
    // Handle the case where result schema might still have refs
    if (mutableSchema && typeof mutableSchema === 'object' && '$ref' in mutableSchema && mutableSchema.$ref) {
      const refName = mutableSchema.$ref.split('/').pop() || 'Any';
      resultTypeName = languageSafeName(refName);
    } else {
      const resultName = getTitle(titleizer(mutableSchema));
      resultTypeName = languageSafeName(resultName);
    }
  } catch (error) {
    // Fallback to generic type if titleizer fails
    resultTypeName = 'Any';
  }

  const methodAliasName = getMethodAliasName(method);
  const params = getParamsTyping(method);

  return `suspend fun ${methodAliasName}(${params}): ${resultTypeName}`;
};

export const getMethodTypings: GetMethodTypings = (openrpcDocument: OpenRPC) => {
  return (openrpcDocument.methods as MethodObject[])
    .map((method: MethodObject) => getMethodTyping(method))
    .join("\n");
};

export const getParamsTypings: GetMethodTypings = (openrpcDocument: OpenRPC) => {
  return (openrpcDocument.methods as MethodObject[])
    .map((method: MethodObject) => getParamsTyping(method))
    .join("\n");
};

const generator: Generator = {
  getMethodAliasName,
  getMethodTypings,
  getParamsTypings,
  getParamsTyping,
};

export default generator;