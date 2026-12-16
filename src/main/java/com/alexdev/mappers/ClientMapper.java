package com.alexdev.mappers;

import com.alexdev.dtos.request.client.ClientCreateDTO;
import com.alexdev.dtos.request.client.ClientUpdateDTO;
import com.alexdev.dtos.response.client.ClientDetailsDTO;
import com.alexdev.domain.client.Client;
import com.alexdev.dtos.response.client.ClientSummaryDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.List;

@Mapper(componentModel = "spring", uses = {AddressMapper.class})
public interface ClientMapper {

    Client clientCreateDTOToClientEntity(ClientCreateDTO clientCreateDTO);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "name", ignore = true)
    @Mapping(target = "cpf", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "phone", ignore = true)
    @Mapping(target = "registrationDate", ignore = true)
    void updateClientFromDTO(
            ClientUpdateDTO clientUpdateDTO,
            @MappingTarget Client client);

    Client clientUpdateDTOToClientEntity(ClientUpdateDTO clientUpdateDTO);

    ClientDetailsDTO clientEntityToClientDetailsDTO(Client client);

    ClientSummaryDTO clientEntityToClientSummaryDTO(Client client);

    List<Client> clientCreateDTOListToClientList(List<ClientCreateDTO> clients);

    List<ClientDetailsDTO> clientEntityListToClientDetailsDTOList(List<Client> clients);

    List<ClientSummaryDTO> clientEntityListToClientSummaryDTOList(List<Client> clients);
}
